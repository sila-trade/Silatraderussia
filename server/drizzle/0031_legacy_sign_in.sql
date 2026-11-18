-- What sign-in kept before Keycloak (docs/build/PREPARATION.md A7): every account has moved to Keycloak (staging on
-- 25 October 2026: 21 of 21, none left with a password hash, an authenticator secret, recovery codes or a passkey).
DROP TABLE "passkeys" CASCADE;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "password_hash";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "totp_secret";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "totp_enabled_at";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "totp_last_step";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "recovery_codes";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "failed_logins";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "locked_until";