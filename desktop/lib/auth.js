'use strict';
// Mật khẩu phần Cài đặt: chỉ lưu bản băm scrypt + muối, không lưu mật khẩu gốc.
const crypto = require('crypto');

const PARAMS = { N: 16384, r: 8, p: 1 };
const KEYLEN = 32;
const MIN_LENGTH = 4;

function checkNewPassword(pw) {
  if (typeof pw !== 'string' || pw.length < MIN_LENGTH) {
    return 'Mật khẩu cần ít nhất ' + MIN_LENGTH + ' ký tự.';
  }
  if (pw.length > 200) return 'Mật khẩu dài quá.';
  return null;
}

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, KEYLEN, PARAMS);
  return { algo: 'scrypt', N: PARAMS.N, r: PARAMS.r, p: PARAMS.p, salt: salt.toString('hex'), hash: hash.toString('hex') };
}

function verifyPassword(pw, rec) {
  if (typeof pw !== 'string' || !rec || rec.algo !== 'scrypt' || !rec.salt || !rec.hash) return false;
  try {
    const expected = Buffer.from(rec.hash, 'hex');
    const got = crypto.scryptSync(pw, Buffer.from(rec.salt, 'hex'), expected.length, { N: rec.N, r: rec.r, p: rec.p });
    return got.length === expected.length && crypto.timingSafeEqual(got, expected);
  } catch (e) {
    return false;
  }
}

module.exports = { checkNewPassword, hashPassword, verifyPassword, MIN_LENGTH };
