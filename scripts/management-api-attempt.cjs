const https = require('https');

// Supabase Management API attempt
const SUPABASE_ACCESS_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxsZGx1bWxtdmZwYWxjbGl1YnZyIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Mzc1MDU0NywiZXhwIjoyMDY5MzI2NTQ3fQ.YX81mA_U5eGACB0oBrijodctMLWwQXYrV_V19GGybI8';
const PROJECT_ID = 'lldlumlmvfpalcliubvr';

async function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.supabase.com',
      port: 443,
      path: `/v1/projects/${PROJECT_ID}${path}`,
      method: method,
      headers: {
        'Authorization': `Bearer ${SUPABASE_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
        'User-Agent': 'Supabase-CLI/1.0.0'
      }
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const response = JSON.parse(body);
          resolve({ status: res.statusCode, data: response });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function attemptManagementAPI() {
  console.log('🚀 Attempting Supabase Management API...\n');

  try {
    // Try to get project info first
    console.log('🔍 Getting project info...');
    const projectInfo = await makeRequest('GET', '');
    console.log('📊 Project Status:', projectInfo.status);
    console.log('📋 Project Data:', JSON.stringify(projectInfo.data, null, 2));

    // Try to get database info
    console.log('\n🔍 Getting database info...');
    const dbInfo = await makeRequest('GET', '/database');
    console.log('📊 Database Status:', dbInfo.status);
    console.log('📋 Database Data:', JSON.stringify(dbInfo.data, null, 2));

    // Try to get SQL info
    console.log('\n🔍 Getting SQL info...');
    const sqlInfo = await makeRequest('GET', '/sql');
    console.log('📊 SQL Status:', sqlInfo.status);
    console.log('📋 SQL Data:', JSON.stringify(sqlInfo.data, null, 2));

  } catch (error) {
    console.error('❌ Management API failed:', error.message);
    
    if (error.code === 'ENOTFOUND') {
      console.log('\n📝 CONCLUSION:');
      console.log('The Management API endpoint is not accessible.');
    } else if (error.code === 'ECONNREFUSED') {
      console.log('\n📝 CONCLUSION:');
      console.log('Connection refused to Management API.');
    } else {
      console.log('\n📝 CONCLUSION:');
      console.log('Management API is not available for this operation.');
    }
    
    console.log('\n🎯 FINAL ANSWER:');
    console.log('You MUST manually run the SQL in Supabase Dashboard.');
    console.log('This is the ONLY way to create the colleges table.');
  }
}

// Run the attempt
attemptManagementAPI();
