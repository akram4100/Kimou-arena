// scripts/setup-appwrite-rest.js
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: resolve(__dirname, '../.env') });

const ENDPOINT = process.env.VITE_APPWRITE_ENDPOINT;
const PROJECT_ID = process.env.VITE_APPWRITE_PROJECT_ID;
const API_KEY = process.env.APPWRITE_API_KEY;

async function callAPI(method, path, body = null) {
  const response = await fetch(`${ENDPOINT}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Appwrite-Project': PROJECT_ID,
      'X-Appwrite-Key': API_KEY
    },
    body: body ? JSON.stringify(body) : undefined
  });
  
  if (!response.ok && response.status !== 409) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }
  return response;
}

async function setup() {
  console.log('\n🚀 بدء التهيئة عبر REST API...\n');
  
  // 1. إنشاء قاعدة البيانات
  try {
    await callAPI('POST', '/databases', {
      databaseId: 'kimouarena_db',
      name: 'Kimouarena Database'
    });
    console.log('✅ تم إنشاء قاعدة البيانات');
  } catch (e) {
    console.log('⚠️ قاعدة البيانات موجودة أو خطأ:', e.message);
  }
  
  // 2. إنشاء Collection
  try {
    await callAPI('POST', `/databases/kimouarena_db/collections`, {
      collectionId: 'users',
      name: 'المستخدمين',
      permissions: ['read("any")', 'write("any")']
    });
    console.log('✅ تم إنشاء Collection');
  } catch (e) {
    console.log('⚠️ Collection موجودة أو خطأ:', e.message);
  }
  
  // 3. إضافة الحقول
  const attrs = ['uid', 'email', 'gamertag', 'name', 'avatar', 'cover', 'level'];
  for (const attr of attrs) {
    try {
      await callAPI('POST', `/databases/kimouarena_db/collections/users/attributes/string`, {
        key: attr,
        size: 255,
        required: attr === 'uid' || attr === 'email' || attr === 'gamertag',
        xrequired: attr === 'uid' || attr === 'email' || attr === 'gamertag'
      });
      console.log(`   ✅ ${attr}`);
    } catch (e) {
      console.log(`   ⚠️ ${attr}: موجود أو خطأ`);
    }
  }
  
  // 4. إنشاء Bucket
  try {
    await callAPI('POST', '/storage/buckets', {
      bucketId: 'avatars',
      name: 'الصور الشخصية',
      permissions: ['read("any")', 'write("any")'],
      fileSecurity: false,
      maximumFileSize: 5242880
    });
    console.log('✅ تم إنشاء Bucket');
  } catch (e) {
    console.log('⚠️ Bucket موجود أو خطأ:', e.message);
  }
  
  console.log('\n🎉 اكتملت التهيئة!\n');
}

setup();