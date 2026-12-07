import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  generateComplaintRef,
  generateTrackingId,
  generateTransactionId,
  hashPassword,
  loadDatabase,
  normalizeIdentifier,
  saveDatabase,
  StoredUser,
  toPublicUser,
  verifyPassword,
  formatBengaliTimestamp,
} from './server/db';
import { SERVICES_CATALOG } from './src/data/services';
import {
  ApplicationStatus,
  AuthUser,
  ComplaintSubmission,
  DeliveryMode,
  DigitalApplication,
  NoticeItem,
  PaymentMethod,
  UserRole,
} from './src/types/portal';
import {
  buildStatusTimeline,
  calculateFeeBreakdown,
  mergeInstitutionInfo,
  sanitizeServicesCatalog,
  validateBangladeshMobile,
  validateNidNumber,
  validateUsername,
} from './src/utils/portalLogic';

dotenv.config();

const PORT = 3000;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  sub: string;
  role: UserRole;
  exp: number;
}

interface AuthedRequest extends Request {
  user?: AuthUser;
}

function signToken(payload: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!parsed.sub || !parsed.role || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getOptionalAuthUser(req: Request): AuthUser | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) return undefined;

  const db = loadDatabase();
  const user = db.users.find((u) => u.id === payload.sub);
  if (user) {
    return toPublicUser(user);
  }
  if (payload.role === 'officer' && payload.sub === 'officer-env-admin') {
    return {
      id: 'officer-env-admin',
      role: 'officer',
      fullNameBn: 'প্রশাসনিক কর্মকর্তা',
      mobile: '01711100001',
      designation: 'দায়িত্বপ্রাপ্ত কর্মকর্তা',
    };
  }
  if (payload.role === 'admin' && payload.sub === 'admin-env-root') {
    return {
      id: 'admin-env-root',
      role: 'admin',
      username: process.env.ADMIN_PORTAL_USERNAME?.trim() || 'admin',
      fullNameBn: 'সুপার অ্যাডমিন',
      mobile: '01700000000',
      designation: 'সিস্টেম অ্যাডমিনিস্ট্রেটর',
    };
  }
  return undefined;
}

function requireAuth(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const user = getOptionalAuthUser(req);
    if (!user) {
      res.status(401).json({ error: 'অনুগ্রহ করে প্রথমে লগইন করুন।' });
      return;
    }
    if (roles.length > 0 && !roles.includes(user.role)) {
      res.status(403).json({ error: 'এই কাজের জন্য আপনার অনুমতি নেই।' });
      return;
    }
    req.user = user;
    next();
  };
}

function cleanStr(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Ensure DB exists on startup
  loadDatabase();

  // Public: notices & site config
  app.get('/api/notices', (_req, res) => {
    const db = loadDatabase();
    res.json({ notices: db.notices });
  });

  app.get('/api/site-config', (_req, res) => {
    const db = loadDatabase();
    res.json({ siteConfig: db.siteConfig });
  });

  // Public: officer first-run setup status
  app.get('/api/auth/officer-setup-status', (_req, res) => {
    const db = loadDatabase();
    const hasEnvPasscode = Boolean(
      process.env.OFFICER_PORTAL_PASSCODE &&
        process.env.OFFICER_PORTAL_PASSCODE.trim().length > 0
    );
    const hasClaimedOfficer =
      db.officerClaimed || db.users.some((u) => u.role === 'officer');
    res.json({
      needsInitialSetup: !hasEnvPasscode && !hasClaimedOfficer,
      hasEnvPasscode,
    });
  });

  // Public one-time first-run officer claim (locked once claimed or env passcode set)
  app.post('/api/auth/officer-claim', (req, res) => {
    const hasEnvPasscode = Boolean(
      process.env.OFFICER_PORTAL_PASSCODE &&
        process.env.OFFICER_PORTAL_PASSCODE.trim().length > 0
    );
    const db = loadDatabase();
    const hasClaimedOfficer =
      db.officerClaimed || db.users.some((u) => u.role === 'officer');

    if (hasEnvPasscode || hasClaimedOfficer) {
      res.status(409).json({
        error: 'কর্মকর্তা অ্যাকাউন্ট ইতোমধ্যে সেটআপ করা হয়েছে। অনুগ্রহ করে লগইন করুন।',
      });
      return;
    }

    const fullNameBn = cleanStr(req.body?.fullNameBn, 120);
    const designation = cleanStr(req.body?.designation, 120) || 'প্রশাসনিক কর্মকর্তা';
    const mobile = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
    const nid = normalizeIdentifier(cleanStr(req.body?.nid, 25));
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!fullNameBn || !validateBangladeshMobile(mobile)) {
      res.status(400).json({ error: 'কর্মকর্তার সঠিক নাম এবং ১১ ডিজিটের মোবাইল নম্বর দিন।' });
      return;
    }
    if (nid && !validateNidNumber(nid)) {
      res.status(400).json({ error: 'সঠিক ১০, ১৩ বা ১৭ ডিজিটের এনআইডি নম্বর দিন।' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const officerUser: StoredUser = {
      id: `off-${crypto.randomUUID()}`,
      role: 'officer',
      fullNameBn,
      designation,
      mobile,
      nid: nid || undefined,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(officerUser);
    db.officerClaimed = true;
    saveDatabase(db);

    const token = signToken({
      sub: officerUser.id,
      role: 'officer',
      exp: Date.now() + TOKEN_TTL_MS,
    });

    res.status(201).json({
      token,
      user: toPublicUser(officerUser),
      message: 'কর্মকর্তা অ্যাকাউন্ট সফলভাবে সেটআপ সম্পন্ন হয়েছে।',
    });
  });

  // Public: admin first-run setup status
  app.get('/api/auth/admin-setup-status', (_req, res) => {
    const db = loadDatabase();
    const hasEnvPasscode = Boolean(
      process.env.ADMIN_PORTAL_PASSCODE &&
        process.env.ADMIN_PORTAL_PASSCODE.trim().length > 0
    );
    const hasClaimedAdmin =
      db.adminClaimed || db.users.some((u) => u.role === 'admin');
    res.json({
      needsInitialSetup: !hasEnvPasscode && !hasClaimedAdmin,
      hasEnvPasscode,
    });
  });

  // Public one-time first-run admin claim (locked once claimed or env passcode set)
  app.post('/api/auth/admin-claim', (req, res) => {
    const hasEnvPasscode = Boolean(
      process.env.ADMIN_PORTAL_PASSCODE &&
        process.env.ADMIN_PORTAL_PASSCODE.trim().length > 0
    );
    const db = loadDatabase();
    const hasClaimedAdmin =
      db.adminClaimed || db.users.some((u) => u.role === 'admin');

    if (hasEnvPasscode || hasClaimedAdmin) {
      res.status(409).json({
        error: 'অ্যাডমিন অ্যাকাউন্ট ইতোমধ্যে সেটআপ করা হয়েছে। অনুগ্রহ করে লগইন করুন।',
      });
      return;
    }

    const username = cleanStr(req.body?.username, 32).toLowerCase();
    const fullNameBn = cleanStr(req.body?.fullNameBn, 120) || 'সুপার অ্যাডমিন';
    const mobileRaw = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!validateUsername(username)) {
      res.status(400).json({
        error: 'সঠিক ইউজারনেম দিন (৩ থেকে ৩২ অক্ষর, ইংরেজি অক্ষর বা সংখ্যা)।',
      });
      return;
    }
    if (mobileRaw && !validateBangladeshMobile(mobileRaw)) {
      res.status(400).json({ error: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন অথবা খালি রাখুন।' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'অ্যাডমিন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const adminUser: StoredUser = {
      id: `adm-${crypto.randomUUID()}`,
      role: 'admin',
      username,
      fullNameBn,
      designation: 'সিস্টেম অ্যাডমিনিস্ট্রেটর',
      mobile: mobileRaw || '01700000000',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(adminUser);
    db.adminClaimed = true;
    saveDatabase(db);

    const token = signToken({
      sub: adminUser.id,
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
    });

    res.status(201).json({
      token,
      user: toPublicUser(adminUser),
      message: 'অ্যাডমিন অ্যাকাউন্ট সফলভাবে সক্রিয় হয়েছে।',
    });
  });

  // Public: citizen registration
  app.post('/api/auth/register', (req, res) => {
    const fullNameBn = cleanStr(req.body?.fullNameBn, 120);
    const fullNameEn = cleanStr(req.body?.fullNameEn, 120);
    const fatherName = cleanStr(req.body?.fatherName, 120);
    const motherName = cleanStr(req.body?.motherName, 120);
    const dateOfBirth = cleanStr(req.body?.dateOfBirth, 30);
    const gender = cleanStr(req.body?.gender, 30);
    const nid = normalizeIdentifier(cleanStr(req.body?.nid, 25));
    const mobile = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
    const email = cleanStr(req.body?.email, 120);
    const permanentAddress = cleanStr(req.body?.permanentAddress, 300);
    const presentAddress = cleanStr(req.body?.presentAddress, 300);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!fullNameBn || !fatherName || !motherName) {
      res.status(400).json({ error: 'পূর্ণ নাম, পিতার নাম ও মাতার নাম আবশ্যক।' });
      return;
    }
    if (!validateNidNumber(nid)) {
      res.status(400).json({ error: 'সঠিক ১০ বা ১৭ ডিজিটের জাতীয় পরিচয়পত্র (NID) নম্বর দিন।' });
      return;
    }
    if (!validateBangladeshMobile(mobile)) {
      res.status(400).json({ error: 'সঠিক বাংলাদেশী মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।' });
      return;
    }
    if (!permanentAddress || !presentAddress) {
      res.status(400).json({ error: 'স্থায়ী ও বর্তমান ঠিকানা প্রদান করুন।' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'পাসওয়ার্ড ও নিশ্চিত পাসওয়ার্ড মিলছে না।' });
      return;
    }

    const db = loadDatabase();
    const exists = db.users.find(
      (u) => u.mobile === mobile || (u.nid && u.nid === nid)
    );
    if (exists) {
      res.status(409).json({
        error: 'এই মোবাইল নম্বর বা এনআইডি দিয়ে ইতোমধ্যে অ্যাকাউন্ট তৈরি করা আছে।',
      });
      return;
    }

    const newUser: StoredUser = {
      id: `cit-${crypto.randomUUID()}`,
      role: 'citizen',
      fullNameBn,
      fullNameEn: fullNameEn || undefined,
      fatherName,
      motherName,
      dateOfBirth: dateOfBirth || undefined,
      gender: gender || undefined,
      nid,
      mobile,
      email: email || undefined,
      permanentAddress,
      presentAddress,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    saveDatabase(db);

    const token = signToken({
      sub: newUser.id,
      role: 'citizen',
      exp: Date.now() + TOKEN_TTL_MS,
    });

    res.status(201).json({
      token,
      user: toPublicUser(newUser),
      message: 'নাগরিক রেজিস্ট্রেশন সফলভাবে সম্পন্ন হয়েছে।',
    });
  });

  // Public: login (citizen, officer, or admin)
  app.post('/api/auth/login', (req, res) => {
    const rawRole = req.body?.role;
    const role: UserRole =
      rawRole === 'admin' ? 'admin' : rawRole === 'officer' ? 'officer' : 'citizen';
    const rawIdentifier = cleanStr(req.body?.identifier, 60);
    const identifier = normalizeIdentifier(rawIdentifier);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'লগইন আইডি/ইউজারনেম এবং পাসওয়ার্ড দিন।' });
      return;
    }

    const db = loadDatabase();

    if (role === 'admin') {
      const lowered = rawIdentifier.trim().toLowerCase();
      const envPasscode = process.env.ADMIN_PORTAL_PASSCODE?.trim();
      const envUsername = (process.env.ADMIN_PORTAL_USERNAME?.trim() || 'admin').toLowerCase();
      if (envPasscode && envPasscode.length > 0 && lowered === envUsername) {
        const inputBuf = Buffer.from(password, 'utf8');
        const envBuf = Buffer.from(envPasscode, 'utf8');
        if (inputBuf.length === envBuf.length && crypto.timingSafeEqual(inputBuf, envBuf)) {
          const matchedAdmin = db.users.find(
            (u) =>
              u.role === 'admin' &&
              (u.username?.toLowerCase() === lowered || u.mobile === identifier)
          );
          const adminUser: AuthUser = matchedAdmin
            ? toPublicUser(matchedAdmin)
            : {
                id: 'admin-env-root',
                role: 'admin',
                username: envUsername,
                fullNameBn: 'সুপার অ্যাডমিন',
                mobile: '01700000000',
                designation: 'সিস্টেম অ্যাডমিনিস্ট্রেটর',
              };
          const token = signToken({
            sub: adminUser.id,
            role: 'admin',
            exp: Date.now() + TOKEN_TTL_MS,
          });
          res.json({ token, user: adminUser });
          return;
        }
      }

      const admin = db.users.find(
        (u) =>
          u.role === 'admin' &&
          ((u.username && u.username.toLowerCase() === lowered) ||
            u.mobile === identifier ||
            (u.nid && u.nid === identifier))
      );
      if (!admin || !verifyPassword(password, admin.passwordHash)) {
        res.status(401).json({ error: 'অ্যাডমিন ইউজারনেম বা পাসওয়ার্ড সঠিক নয়।' });
        return;
      }
      const token = signToken({
        sub: admin.id,
        role: 'admin',
        exp: Date.now() + TOKEN_TTL_MS,
      });
      res.json({ token, user: toPublicUser(admin) });
      return;
    }

    if (role === 'officer') {
      const envPasscode = process.env.OFFICER_PORTAL_PASSCODE?.trim();
      if (envPasscode && envPasscode.length > 0) {
        const inputBuf = Buffer.from(password, 'utf8');
        const envBuf = Buffer.from(envPasscode, 'utf8');
        if (inputBuf.length === envBuf.length && crypto.timingSafeEqual(inputBuf, envBuf)) {
          const matchedOfficer = db.users.find(
            (u) =>
              u.role === 'officer' &&
              (u.mobile === identifier || u.nid === identifier)
          );
          const officerUser: AuthUser = matchedOfficer
            ? toPublicUser(matchedOfficer)
            : {
                id: 'officer-env-admin',
                role: 'officer',
                fullNameBn: 'প্রশাসনিক কর্মকর্তা',
                mobile: identifier,
                designation: 'দায়িত্বপ্রাপ্ত কর্মকর্তা',
              };
          const token = signToken({
            sub: officerUser.id,
            role: 'officer',
            exp: Date.now() + TOKEN_TTL_MS,
          });
          res.json({ token, user: officerUser });
          return;
        }
      }

      const officer = db.users.find(
        (u) =>
          u.role === 'officer' &&
          (u.mobile === identifier || (u.nid && u.nid === identifier))
      );
      if (!officer || !verifyPassword(password, officer.passwordHash)) {
        res.status(401).json({ error: 'কর্মকর্তার আইডি বা পাসওয়ার্ড সঠিক নয়।' });
        return;
      }
      const token = signToken({
        sub: officer.id,
        role: 'officer',
        exp: Date.now() + TOKEN_TTL_MS,
      });
      res.json({ token, user: toPublicUser(officer) });
      return;
    }

    const citizen = db.users.find(
      (u) =>
        u.role === 'citizen' &&
        (u.mobile === identifier || (u.nid && u.nid === identifier))
    );
    if (!citizen || !verifyPassword(password, citizen.passwordHash)) {
      res.status(401).json({ error: 'মোবাইল নম্বর/এনআইডি অথবা পাসওয়ার্ড ভুল হয়েছে।' });
      return;
    }

    const token = signToken({
      sub: citizen.id,
      role: 'citizen',
      exp: Date.now() + TOKEN_TTL_MS,
    });
    res.json({ token, user: toPublicUser(citizen) });
  });

  // Protected: current profile & my items
  app.get('/api/citizen/me', requireAuth(), (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.get('/api/citizen/my-items', requireAuth(), (req: AuthedRequest, res) => {
    const user = req.user!;
    const db = loadDatabase();
    const applications = db.applications.filter(
      (a) =>
        a.citizenUserId === user.id ||
        a.mobile === user.mobile ||
        (user.nid && a.nid === user.nid)
    );
    const complaints = db.complaints.filter(
      (c) => c.citizenUserId === user.id || c.mobile === user.mobile
    );
    res.json({ applications, complaints });
  });

  // Public: submit digital service application with delivery mode & digital payment
  app.post('/api/applications', (req, res) => {
    const db = loadDatabase();
    const activeServices =
      db.siteConfig.services && db.siteConfig.services.length > 0
        ? db.siteConfig.services
        : SERVICES_CATALOG;
    const serviceId = cleanStr(req.body?.serviceId, 80);
    const service = activeServices.find((s) => s.id === serviceId);
    if (!service) {
      res.status(400).json({ error: 'সঠিক সেবার ধরন নির্বাচন করুন।' });
      return;
    }

    const applicantName = cleanStr(req.body?.applicantName, 120);
    const fatherName = cleanStr(req.body?.fatherName, 120);
    const motherName = cleanStr(req.body?.motherName, 120);
    const nid = normalizeIdentifier(cleanStr(req.body?.nid, 25));
    const mobile = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
    const email = cleanStr(req.body?.email, 120);
    const address = cleanStr(req.body?.address, 300);
    const reason = cleanStr(req.body?.reason, 1000);
    const deliveryMode = req.body?.deliveryMode as DeliveryMode;
    const postalAddress = cleanStr(req.body?.postalAddress, 300);
    const paymentMethod = req.body?.paymentMethod as PaymentMethod;
    const attachmentNames = Array.isArray(req.body?.attachmentNames)
      ? req.body.attachmentNames
          .filter((x: unknown) => typeof x === 'string')
          .map((x: string) => x.trim().slice(0, 120))
          .slice(0, 5)
      : [];

    if (!applicantName || !fatherName) {
      res.status(400).json({ error: 'আবেদনকারীর পূর্ণ নাম ও পিতার নাম আবশ্যক।' });
      return;
    }
    if (!validateNidNumber(nid)) {
      res.status(400).json({ error: 'সঠিক ১০, ১৩ বা ১৭ ডিজিটের এনআইডি নম্বর দিন।' });
      return;
    }
    if (!validateBangladeshMobile(mobile)) {
      res.status(400).json({ error: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01XXXXXXXXX)।' });
      return;
    }
    if (!address) {
      res.status(400).json({ error: 'পূর্ণ ঠিকানা প্রদান করুন।' });
      return;
    }
    if (!['online', 'physical_postal', 'both'].includes(deliveryMode)) {
      res.status(400).json({ error: 'সনদ গ্রহণের মাধ্যম নির্বাচন করুন।' });
      return;
    }
    if (!['bkash', 'nagad', 'rocket', 'card'].includes(paymentMethod)) {
      res.status(400).json({ error: 'ডিজিটাল পেমেন্টের মাধ্যম নির্বাচন করুন।' });
      return;
    }

    const fee = calculateFeeBreakdown(service.baseFee, deliveryMode);
    const authUser = getOptionalAuthUser(req);
    const nowStr = formatBengaliTimestamp();
    const trackingId = generateTrackingId(db.applications.length);
    const transactionId = generateTransactionId(paymentMethod);

    const newApp: DigitalApplication = {
      id: `app-${crypto.randomUUID()}`,
      trackingId,
      serviceId: service.id,
      serviceName: service.name,
      applicantName,
      fatherName,
      motherName: motherName || 'প্রযোজ্য নয়',
      nid,
      mobile,
      email: email || undefined,
      address,
      reason: reason || `${service.name} এর জন্য আবেদন`,
      attachmentNames,
      deliveryMode,
      postalAddress:
        deliveryMode !== 'online' ? postalAddress || address : undefined,
      paymentMethod,
      paymentStatus: 'paid',
      transactionId,
      baseFee: fee.baseFee,
      deliveryFee: fee.deliveryFee,
      totalFee: fee.totalFee,
      status: 'submitted',
      citizenUserId: authUser?.id,
      createdAt: nowStr,
      updatedAt: nowStr,
      timeline: buildStatusTimeline('submitted', deliveryMode, nowStr, nowStr),
    };

    db.applications.unshift(newApp);
    saveDatabase(db);

    res.status(201).json({
      application: newApp,
      message: 'ডিজিটাল পেমেন্ট ও আবেদন সফলভাবে সম্পন্ন হয়েছে।',
    });
  });

  // Public: application tracking (requires matching trackingId + mobile)
  app.get('/api/applications/track', (req, res) => {
    const trackingId = cleanStr(req.query?.trackingId, 40).toUpperCase();
    const mobile = normalizeIdentifier(cleanStr(req.query?.mobile, 25));

    if (!trackingId || !validateBangladeshMobile(mobile)) {
      res.status(400).json({
        error: 'সঠিক ট্রাকিং নম্বর এবং আবেদনে ব্যবহৃত মোবাইল নম্বর দিন।',
      });
      return;
    }

    const db = loadDatabase();
    const found = db.applications.find(
      (a) =>
        a.trackingId.toUpperCase() === trackingId &&
        normalizeIdentifier(a.mobile) === mobile
    );
    if (!found) {
      res.status(404).json({
        error: 'প্রদত্ত ট্রাকিং নম্বর ও মোবাইল নম্বরের সাথে মিল কোনো আবেদন পাওয়া যায়নি।',
      });
      return;
    }

    res.json({ application: found });
  });

  // Public: submit complaint or suggestion
  app.post('/api/complaints', (req, res) => {
    const type = req.body?.type;
    if (type !== 'অভিযোগ' && type !== 'পরামর্শ') {
      res.status(400).json({ error: 'অভিযোগ অথবা পরামর্শ নির্বাচন করুন।' });
      return;
    }

    const name = cleanStr(req.body?.name, 120);
    const mobile = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
    const subject = cleanStr(req.body?.subject, 180);
    const details = cleanStr(req.body?.details, 2000);
    const attachmentName = cleanStr(req.body?.attachmentName, 140);

    if (!name || !subject || !details) {
      res.status(400).json({ error: 'আপনার নাম, বিষয় ও বিস্তারিত বিবরণ আবশ্যক।' });
      return;
    }
    if (!validateBangladeshMobile(mobile)) {
      res.status(400).json({ error: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।' });
      return;
    }

    const authUser = getOptionalAuthUser(req);
    const db = loadDatabase();
    const nowStr = formatBengaliTimestamp();
    const referenceId = generateComplaintRef(db.complaints.length);

    const newComplaint: ComplaintSubmission = {
      id: `cmp-${crypto.randomUUID()}`,
      referenceId,
      type,
      name,
      mobile,
      subject,
      details,
      attachmentName: attachmentName || undefined,
      status: 'গৃহীত',
      citizenUserId: authUser?.id,
      createdAt: nowStr,
      updatedAt: nowStr,
    };

    db.complaints.unshift(newComplaint);
    saveDatabase(db);

    res.status(201).json({
      complaint: newComplaint,
      message: `আপনার ${type} সফলভাবে দাখিল হয়েছে।`,
    });
  });

  // Public: track complaint/suggestion
  app.get('/api/complaints/track', (req, res) => {
    const referenceId = cleanStr(req.query?.referenceId, 40).toUpperCase();
    const mobile = normalizeIdentifier(cleanStr(req.query?.mobile, 25));

    if (!referenceId || !validateBangladeshMobile(mobile)) {
      res.status(400).json({
        error: 'সঠিক রেফারেন্স নম্বর ও মোবাইল নম্বর দিন।',
      });
      return;
    }

    const db = loadDatabase();
    const found = db.complaints.find(
      (c) =>
        c.referenceId.toUpperCase() === referenceId &&
        normalizeIdentifier(c.mobile) === mobile
    );
    if (!found) {
      res.status(404).json({
        error: 'প্রদত্ত রেফারেন্স নম্বর ও মোবাইল নম্বরে কোনো তথ্য পাওয়া যায়নি।',
      });
      return;
    }

    res.json({ complaint: found });
  });

  // Officer & Admin protected routes
  app.get('/api/officer/overview', requireAuth('officer', 'admin'), (req: AuthedRequest, res) => {
    const db = loadDatabase();
    res.json({
      applications: db.applications,
      complaints: db.complaints,
      notices: db.notices,
      siteConfig: db.siteConfig,
      users:
        req.user?.role === 'admin'
          ? db.users.map((u) => ({
              ...toPublicUser(u),
              createdAt: u.createdAt,
            }))
          : undefined,
    });
  });

  app.patch(
    '/api/officer/applications/:id',
    requireAuth('officer', 'admin'),
    (req, res) => {
      const id = cleanStr(req.params.id, 80);
      const status = req.body?.status as ApplicationStatus;
      const officerNote = cleanStr(req.body?.officerNote, 500);

      if (
        !['submitted', 'verifying', 'approved', 'dispatched', 'rejected'].includes(
          status
        )
      ) {
        res.status(400).json({ error: 'সঠিক অবস্থা নির্বাচন করুন।' });
        return;
      }

      const db = loadDatabase();
      const idx = db.applications.findIndex((a) => a.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'আবেদনটি পাওয়া যায়নি।' });
        return;
      }

      const current = db.applications[idx];
      const nowStr = formatBengaliTimestamp();
      const updated: DigitalApplication = {
        ...current,
        status,
        officerNote: officerNote || current.officerNote,
        updatedAt: nowStr,
        timeline: buildStatusTimeline(
          status,
          current.deliveryMode,
          current.createdAt,
          nowStr
        ),
      };
      db.applications[idx] = updated;
      saveDatabase(db);

      res.json({ application: updated });
    }
  );

  app.patch(
    '/api/officer/complaints/:id',
    requireAuth('officer', 'admin'),
    (req, res) => {
      const id = cleanStr(req.params.id, 80);
      const status = req.body?.status;
      const officerReply = cleanStr(req.body?.officerReply, 600);

      if (!['গৃহীত', 'পর্যালোচনাধীন', 'সমাধানকৃত'].includes(status)) {
        res.status(400).json({ error: 'সঠিক অবস্থা নির্বাচন করুন।' });
        return;
      }

      const db = loadDatabase();
      const idx = db.complaints.findIndex((c) => c.id === id);
      if (idx === -1) {
        res.status(404).json({ error: 'অভিযোগ/পরামর্শ পাওয়া যায়নি।' });
        return;
      }

      const updated: ComplaintSubmission = {
        ...db.complaints[idx],
        status,
        officerReply: officerReply || db.complaints[idx].officerReply,
        updatedAt: formatBengaliTimestamp(),
      };
      db.complaints[idx] = updated;
      saveDatabase(db);

      res.json({ complaint: updated });
    }
  );

  app.post(
    '/api/officer/notices',
    requireAuth('officer', 'admin'),
    (req: AuthedRequest, res) => {
      const title = cleanStr(req.body?.title, 200);
      const category = req.body?.category;
      const summary = cleanStr(req.body?.summary, 400);
      const body = cleanStr(req.body?.body, 2500);
      const isUrgent = Boolean(req.body?.isUrgent);

      if (
        !['প্রশাসনিক', 'ট্যাক্স ও রাজস্ব', 'উন্নয়ন ও টেন্ডার', 'জনসচেতনতা'].includes(
          category
        )
      ) {
        res.status(400).json({ error: 'সঠিক নোটিশ বিভাগ নির্বাচন করুন।' });
        return;
      }
      if (!title || !summary || !body) {
        res.status(400).json({ error: 'শিরোনাম, সারসংক্ষেপ ও বিস্তারিত আবশ্যক।' });
        return;
      }

      const db = loadDatabase();
      const notice: NoticeItem = {
        id: `ntc-${crypto.randomUUID()}`,
        refNo: `স্মারক নং: পউসি/২০২৬/${145 + db.notices.length}`,
        title,
        category,
        publishedAt: formatBengaliTimestamp().split(' ')[0],
        summary,
        body,
        isUrgent,
        publishedBy: req.user?.fullNameBn || 'প্রশাসনিক কর্মকর্তা',
      };

      db.notices.unshift(notice);
      saveDatabase(db);

      res.status(201).json({ notice });
    }
  );

  // Officer & Admin: update website details (institution info, officials, emergency contacts, services)
  const handleUpdateSiteConfig = (req: AuthedRequest, res: Response) => {
    const db = loadDatabase();
    const current = db.siteConfig;
    const nextInstitution = req.body?.institution
      ? mergeInstitutionInfo(current.institution, req.body.institution)
      : current.institution;

    const nextOfficials = Array.isArray(req.body?.officials)
      ? req.body.officials
          .slice(0, 30)
          .map((o: Record<string, unknown>, idx: number) => ({
            id: cleanStr(o?.id, 60) || `off-${idx + 1}`,
            name: cleanStr(o?.name, 120) || 'কর্মকর্তা',
            designation: cleanStr(o?.designation, 120) || 'দায়িত্বপ্রাপ্ত কর্মকর্তা',
            department: cleanStr(o?.department, 120) || 'সাধারণ শাখা',
            isAdministrator: Boolean(o?.isAdministrator),
            photoUrl:
              typeof o?.photoUrl === 'string' &&
              o.photoUrl.startsWith('/src/assets/images/')
                ? o.photoUrl
                : undefined,
            phone: cleanStr(o?.phone, 40),
            email: cleanStr(o?.email, 120),
            roomNo: cleanStr(o?.roomNo, 80),
            officeHours: cleanStr(o?.officeHours, 120),
            message: cleanStr(o?.message, 600) || undefined,
          }))
      : current.officials;

    const nextContacts = Array.isArray(req.body?.emergencyContacts)
      ? req.body.emergencyContacts
          .slice(0, 30)
          .map((c: Record<string, unknown>, idx: number) => ({
            id: cleanStr(c?.id, 60) || `emg-${idx + 1}`,
            title: cleanStr(c?.title, 150) || 'জরুরী সেবা',
            number: cleanStr(c?.number, 40) || '৯৯৯',
            availability: cleanStr(c?.availability, 80) || '২৪ ঘণ্টা',
            category:
              c?.category === 'জরুরী' ||
              c?.category === 'পৌর সেবা' ||
              c?.category === 'স্বাস্থ্য ও নিরাপত্তা'
                ? c.category
                : 'পৌর সেবা',
            note: cleanStr(c?.note, 300),
          }))
      : current.emergencyContacts;

    const nextServices =
      req.user?.role === 'admin' && Array.isArray(req.body?.services)
        ? sanitizeServicesCatalog(current.services, req.body.services)
        : current.services;

    db.siteConfig = {
      institution: nextInstitution,
      officials: nextOfficials,
      emergencyContacts: nextContacts,
      services: nextServices,
    };
    saveDatabase(db);

    res.json({
      siteConfig: db.siteConfig,
      message: 'ওয়েবসাইটের তথ্য সফলভাবে হালনাগাদ করা হয়েছে।',
    });
  };

  app.put('/api/officer/site-config', requireAuth('officer', 'admin'), handleUpdateSiteConfig);
  app.put('/api/admin/site-config', requireAuth('admin'), handleUpdateSiteConfig);

  // Admin: update or delete notices, applications, complaints
  app.put('/api/admin/notices/:id', requireAuth('admin', 'officer'), (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const db = loadDatabase();
    const idx = db.notices.findIndex((n) => n.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'নোটিশটি পাওয়া যায়নি।' });
      return;
    }
    const existing = db.notices[idx];
    const category = req.body?.category;
    const validCat = [
      'প্রশাসনিক',
      'ট্যাক্স ও রাজস্ব',
      'উন্নয়ন ও টেন্ডার',
      'জনসচেতনতা',
    ].includes(category)
      ? category
      : existing.category;

    db.notices[idx] = {
      ...existing,
      title: cleanStr(req.body?.title, 200) || existing.title,
      category: validCat,
      summary: cleanStr(req.body?.summary, 400) || existing.summary,
      body: cleanStr(req.body?.body, 2500) || existing.body,
      isUrgent:
        typeof req.body?.isUrgent === 'boolean'
          ? req.body.isUrgent
          : existing.isUrgent,
    };
    saveDatabase(db);
    res.json({ notice: db.notices[idx], notices: db.notices });
  });

  app.delete('/api/admin/notices/:id', requireAuth('admin'), (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const db = loadDatabase();
    const before = db.notices.length;
    db.notices = db.notices.filter((n) => n.id !== id);
    if (db.notices.length === before) {
      res.status(404).json({ error: 'নোটিশটি পাওয়া যায়নি।' });
      return;
    }
    saveDatabase(db);
    res.json({ notices: db.notices, message: 'নোটিশ মুছে ফেলা হয়েছে।' });
  });

  app.delete('/api/admin/applications/:id', requireAuth('admin'), (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const db = loadDatabase();
    const before = db.applications.length;
    db.applications = db.applications.filter((a) => a.id !== id);
    if (db.applications.length === before) {
      res.status(404).json({ error: 'আবেদনটি পাওয়া যায়নি।' });
      return;
    }
    saveDatabase(db);
    res.json({ message: 'আবেদনটি তালিকা থেকে মুছে ফেলা হয়েছে।' });
  });

  app.delete('/api/admin/complaints/:id', requireAuth('admin'), (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const db = loadDatabase();
    const before = db.complaints.length;
    db.complaints = db.complaints.filter((c) => c.id !== id);
    if (db.complaints.length === before) {
      res.status(404).json({ error: 'অভিযোগটি পাওয়া যায়নি।' });
      return;
    }
    saveDatabase(db);
    res.json({ message: 'অভিযোগ/পরামর্শ মুছে ফেলা হয়েছে।' });
  });

  // Admin: full user & officer account management
  app.get('/api/admin/users', requireAuth('admin'), (_req, res) => {
    const db = loadDatabase();
    res.json({
      users: db.users.map((u) => ({
        ...toPublicUser(u),
        createdAt: u.createdAt,
      })),
    });
  });

  app.post('/api/admin/users', requireAuth('admin'), (req, res) => {
    const role: UserRole =
      req.body?.role === 'officer'
        ? 'officer'
        : req.body?.role === 'admin'
        ? 'admin'
        : 'citizen';
    const fullNameBn = cleanStr(req.body?.fullNameBn, 120);
    const designation = cleanStr(req.body?.designation, 120);
    const username = cleanStr(req.body?.username, 32).toLowerCase();
    const mobile = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
    const nid = normalizeIdentifier(cleanStr(req.body?.nid, 25));
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!fullNameBn || !validateBangladeshMobile(mobile)) {
      res.status(400).json({ error: 'সঠিক নাম ও ১১ ডিজিটের মোবাইল নম্বর দিন।' });
      return;
    }
    if (role === 'admin' && !validateUsername(username)) {
      res.status(400).json({ error: 'অ্যাডমিনের জন্য সঠিক ইউজারনেম দিন।' });
      return;
    }
    if (nid && !validateNidNumber(nid)) {
      res.status(400).json({ error: 'সঠিক ১০, ১৩ বা ১৭ ডিজিটের এনআইডি দিন।' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const db = loadDatabase();
    const dup = db.users.find(
      (u) =>
        (username && u.username?.toLowerCase() === username) ||
        (u.role === role && u.mobile === mobile)
    );
    if (dup) {
      res.status(409).json({ error: 'এই মোবাইল বা ইউজারনেমে অ্যাকাউন্ট ইতোমধ্যে রয়েছে।' });
      return;
    }

    const created: StoredUser = {
      id: `${role === 'admin' ? 'adm' : role === 'officer' ? 'off' : 'cit'}-${crypto.randomUUID()}`,
      role,
      username: username || undefined,
      fullNameBn,
      designation:
        designation ||
        (role === 'officer'
          ? 'দায়িত্বপ্রাপ্ত কর্মকর্তা'
          : role === 'admin'
          ? 'সিস্টেম অ্যাডমিনিস্ট্রেটর'
          : undefined),
      mobile,
      nid: nid || undefined,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    db.users.push(created);
    if (role === 'officer') db.officerClaimed = true;
    if (role === 'admin') db.adminClaimed = true;
    saveDatabase(db);

    res.status(201).json({
      user: { ...toPublicUser(created), createdAt: created.createdAt },
      message: 'নতুন অ্যাকাউন্ট সফলভাবে তৈরি করা হয়েছে।',
    });
  });

  app.patch('/api/admin/users/:id', requireAuth('admin'), (req, res) => {
    const id = cleanStr(req.params.id, 80);
    const db = loadDatabase();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'ব্যবহারকারী খুঁজে পাওয়া যায়নি।' });
      return;
    }

    const existing = db.users[idx];
    const fullNameBn = cleanStr(req.body?.fullNameBn, 120) || existing.fullNameBn;
    const designation = cleanStr(req.body?.designation, 120);
    const mobileRaw = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
    const nidRaw = normalizeIdentifier(cleanStr(req.body?.nid, 25));
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (mobileRaw && !validateBangladeshMobile(mobileRaw)) {
      res.status(400).json({ error: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।' });
      return;
    }
    if (nidRaw && !validateNidNumber(nidRaw)) {
      res.status(400).json({ error: 'সঠিক ১০, ১৩ বা ১৭ ডিজিটের এনআইডি দিন।' });
      return;
    }
    if (newPassword && newPassword.length < 6) {
      res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const updated: StoredUser = {
      ...existing,
      fullNameBn,
      designation: designation || existing.designation,
      mobile: mobileRaw || existing.mobile,
      nid: nidRaw || existing.nid,
      passwordHash: newPassword
        ? hashPassword(newPassword)
        : existing.passwordHash,
    };
    db.users[idx] = updated;
    saveDatabase(db);
    res.json({
      user: { ...toPublicUser(updated), createdAt: updated.createdAt },
      message: 'ব্যবহারকারীর তথ্য ও পাসওয়ার্ড হালনাগাদ হয়েছে।',
    });
  });

  app.delete('/api/admin/users/:id', requireAuth('admin'), (req: AuthedRequest, res) => {
    const id = cleanStr(req.params.id, 80);
    if (req.user?.id === id) {
      res.status(400).json({ error: 'নিজের সক্রিয় অ্যাডমিন অ্যাকাউন্ট মুছে ফেলা যাবে না।' });
      return;
    }
    const db = loadDatabase();
    const before = db.users.length;
    db.users = db.users.filter((u) => u.id !== id);
    if (db.users.length === before) {
      res.status(404).json({ error: 'ব্যবহারকারী খুঁজে পাওয়া যায়নি।' });
      return;
    }
    saveDatabase(db);
    res.json({ message: 'ব্যবহারকারী অ্যাকাউন্ট মুছে ফেলা হয়েছে।' });
  });

  // Officer: update own login number, name, designation, or password
  app.put(
    '/api/officer/credentials',
    requireAuth('officer', 'admin'),
    (req: AuthedRequest, res) => {
      const user = req.user!;
      const fullNameBn = cleanStr(req.body?.fullNameBn, 120);
      const designation = cleanStr(req.body?.designation, 120);
      const mobile = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
      const nid = normalizeIdentifier(cleanStr(req.body?.nid, 25));
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword =
        typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (!fullNameBn || !validateBangladeshMobile(mobile)) {
        res.status(400).json({ error: 'সঠিক নাম এবং ১১ ডিজিটের মোবাইল নম্বর দিন।' });
        return;
      }
      if (nid && !validateNidNumber(nid)) {
        res.status(400).json({ error: 'সঠিক ১০, ১৩ বা ১৭ ডিজিটের এনআইডি দিন।' });
        return;
      }
      if (newPassword && newPassword.length < 6) {
        res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
        return;
      }

      const db = loadDatabase();
      const idx = db.users.findIndex((u) => u.id === user.id && u.role === 'officer');

      if (idx === -1) {
        // Env-passcode session saving a persistent officer record
        const envPasscode = process.env.OFFICER_PORTAL_PASSCODE?.trim();
        const inputBuf = Buffer.from(currentPassword, 'utf8');
        const envBuf = Buffer.from(envPasscode || '', 'utf8');
        if (
          !envPasscode ||
          inputBuf.length !== envBuf.length ||
          !crypto.timingSafeEqual(inputBuf, envBuf)
        ) {
          res.status(401).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
          return;
        }
        if (!newPassword) {
          res.status(400).json({ error: 'নতুন পাসওয়ার্ড দিন (কমপক্ষে ৬ অক্ষর)।' });
          return;
        }
        const created: StoredUser = {
          id: `off-${crypto.randomUUID()}`,
          role: 'officer',
          fullNameBn,
          designation: designation || 'প্রশাসনিক কর্মকর্তা',
          mobile,
          nid: nid || undefined,
          passwordHash: hashPassword(newPassword),
          createdAt: new Date().toISOString(),
        };
        db.users.push(created);
        db.officerClaimed = true;
        saveDatabase(db);
        const token = signToken({
          sub: created.id,
          role: 'officer',
          exp: Date.now() + TOKEN_TTL_MS,
        });
        res.json({
          user: toPublicUser(created),
          token,
          message: 'কর্মকর্তা নম্বর ও পাসওয়ার্ড সংরক্ষণ হয়েছে।',
        });
        return;
      }

      const existing = db.users[idx];
      if (!verifyPassword(currentPassword, existing.passwordHash)) {
        res.status(401).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
        return;
      }

      const updated: StoredUser = {
        ...existing,
        fullNameBn,
        designation: designation || existing.designation,
        mobile,
        nid: nid || undefined,
        passwordHash: newPassword
          ? hashPassword(newPassword)
          : existing.passwordHash,
      };
      db.users[idx] = updated;
      saveDatabase(db);

      const token = signToken({
        sub: updated.id,
        role: 'officer',
        exp: Date.now() + TOKEN_TTL_MS,
      });
      res.json({
        user: toPublicUser(updated),
        token,
        message: 'কর্মকর্তা লগইন তথ্য সফলভাবে পরিবর্তন করা হয়েছে।',
      });
    }
  );

  // Admin: update own admin username, name, mobile, and password
  app.put('/api/admin/credentials', requireAuth('admin'), (req: AuthedRequest, res) => {
    const user = req.user!;
    const username = cleanStr(req.body?.username, 32).toLowerCase();
    const fullNameBn = cleanStr(req.body?.fullNameBn, 120) || 'সুপার অ্যাডমিন';
    const mobile = normalizeIdentifier(cleanStr(req.body?.mobile, 25));
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (!validateUsername(username)) {
      res.status(400).json({ error: 'সঠিক ইউজারনেম দিন (কমপক্ষে ৩ অক্ষর)।' });
      return;
    }
    if (mobile && !validateBangladeshMobile(mobile)) {
      res.status(400).json({ error: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।' });
      return;
    }
    if (newPassword && newPassword.length < 6) {
      res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    const db = loadDatabase();
    const idx = db.users.findIndex((u) => u.id === user.id && u.role === 'admin');

    if (idx === -1) {
      const envPasscode = process.env.ADMIN_PORTAL_PASSCODE?.trim();
      const inputBuf = Buffer.from(currentPassword, 'utf8');
      const envBuf = Buffer.from(envPasscode || '', 'utf8');
      if (
        !envPasscode ||
        inputBuf.length !== envBuf.length ||
        !crypto.timingSafeEqual(inputBuf, envBuf)
      ) {
        res.status(401).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
        return;
      }
      if (!newPassword) {
        res.status(400).json({ error: 'নতুন পাসওয়ার্ড দিন (কমপক্ষে ৬ অক্ষর)।' });
        return;
      }
      const created: StoredUser = {
        id: `adm-${crypto.randomUUID()}`,
        role: 'admin',
        username,
        fullNameBn,
        designation: 'সিস্টেম অ্যাডমিনিস্ট্রেটর',
        mobile: mobile || '01700000000',
        passwordHash: hashPassword(newPassword),
        createdAt: new Date().toISOString(),
      };
      db.users.push(created);
      db.adminClaimed = true;
      saveDatabase(db);
      const token = signToken({
        sub: created.id,
        role: 'admin',
        exp: Date.now() + TOKEN_TTL_MS,
      });
      res.json({
        user: toPublicUser(created),
        token,
        message: 'অ্যাডমিন লগইন তথ্য সংরক্ষণ হয়েছে।',
      });
      return;
    }

    const existing = db.users[idx];
    if (!verifyPassword(currentPassword, existing.passwordHash)) {
      res.status(401).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
      return;
    }

    const updated: StoredUser = {
      ...existing,
      username,
      fullNameBn,
      mobile: mobile || existing.mobile,
      passwordHash: newPassword
        ? hashPassword(newPassword)
        : existing.passwordHash,
    };
    db.users[idx] = updated;
    saveDatabase(db);

    const token = signToken({
      sub: updated.id,
      role: 'admin',
      exp: Date.now() + TOKEN_TTL_MS,
    });
    res.json({
      user: toPublicUser(updated),
      token,
      message: 'অ্যাডমিন ইউজারনেম ও পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।',
    });
  });

  // Serve Vite in dev or dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Civic portal server running on http://localhost:${PORT}`);
  });
}

startServer();
