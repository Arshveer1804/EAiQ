#!/usr/bin/env node
// Usage: node scripts/hash-password.mjs
// Prompts for a password (hidden) and prints a hash for AUTH_USERS.
import { randomBytes, scryptSync } from "node:crypto";
import readline from "node:readline";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl._writeToOutput = (s) => { if (s.includes("Password")) process.stdout.write(s); };
rl.question("Password: ", (pw) => {
  rl.close();
  if (!pw || pw.length < 12) { console.error("\nUse at least 12 characters."); process.exit(1); }
  const salt = randomBytes(16);
  const hash = scryptSync(pw, salt, 64);
  console.log(`\nscrypt:${salt.toString("base64url")}:${hash.toString("base64url")}`);
});
