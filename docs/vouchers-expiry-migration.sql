-- Run once in phpMyAdmin if the voucher table was created with an earlier schema.
ALTER TABLE volmer_vouchers
  ALTER COLUMN expires_on SET DEFAULT '2027-01-30';
