#!/usr/bin/env node

/**
 * Pre-publish preparation script
 * Updates placeholders in package.json, PRODUCT.md, and LAUNCH.md with GitHub username/repo URL
 * 
 * Usage: node prep-publish.js <github-username> [repo-name]
 * Example: node prep-publish.js mspworld agent-coordinator
 */

import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const githubUsername = process.argv[2];
const repoName = process.argv[3] || 'agent-coordinator';

if (!githubUsername) {
  console.error('Usage: node prep-publish.js <github-username> [repo-name]');
  console.error('Example: node prep-publish.js mspworld agent-coordinator');
  process.exit(1);
}

const githubUrl = `https://github.com/${githubUsername}/${repoName}`;
const githubRepoUrl = `${githubUrl}.git`;

console.log(`\n📦 Pre-publish preparation for Agent Coordinator`);
console.log(`   GitHub username: ${githubUsername}`);
console.log(`   Repo name: ${repoName}`);
console.log(`   GitHub URL: ${githubUrl}\n`);

// 1. Update package.json
console.log('1. Updating package.json...');
const packageJsonPath = join(__dirname, 'package.json');
const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));

packageJson.repository.url = githubRepoUrl;
packageJson.homepage = `${githubUrl}#readme`;
packageJson.bugs.url = `${githubUrl}/issues`;

writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');
console.log('   ✅ Updated repository, homepage, and bugs URLs');

// 2. Update PRODUCT.md
console.log('2. Updating PRODUCT.md...');
const productMdPath = join(__dirname, 'PRODUCT.md');
let productMd = readFileSync(productMdPath, 'utf8');

productMd = productMd.replace(
  /https:\/\/github\.com\/YOUR_USERNAME\/agent-coordinator/g,
  githubUrl
);

writeFileSync(productMdPath, productMd);
console.log('   ✅ Updated GitHub link');

// 3. Update LAUNCH.md
console.log('3. Updating LAUNCH.md...');
const launchMdPath = join(__dirname, 'LAUNCH.md');
let launchMd = readFileSync(launchMdPath, 'utf8');

launchMd = launchMd.replace(/YOUR_GITHUB_URL/g, githubUrl);

writeFileSync(launchMdPath, launchMd);
console.log('   ✅ Updated all GitHub URLs');

// 4. Summary
console.log('\n✅ Pre-publish preparation complete!\n');
console.log('Next steps:');
console.log('  1. Create GitHub repo (if not exists):');
console.log(`     gh repo create ${repoName} --public --source=. --remote=origin`);
console.log('     OR create manually at: https://github.com/new');
console.log('  2. Push code:');
console.log('     git add .');
console.log('     git commit -m "Prepare v1.9.0 for publish"');
console.log(`     git remote add origin ${githubRepoUrl}`);
console.log('     git push -u origin main');
console.log('  3. Verify npm package name:');
console.log('     npm view agent-coordinator');
console.log('  4. Test local install:');
console.log('     npm pack');
console.log('     npm install -g ./agent-coordinator-1.9.0.tgz');
console.log('  5. Publish:');
console.log('     npm publish --access public\n');
