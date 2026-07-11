import fetch from 'node-fetch';

async function test() {
  console.log("Testing Login...");
  const resLog = await fetch('http://localhost:5001/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'donor@test.com', password: 'password123' })
  });
  const dataLog = await resLog.json();
  const token = dataLog.token;
  console.log("Got Token:", token);

  console.log("Testing Protected Route...");
  const resProtect = await fetch('http://localhost:5001/api/delivery/tasks', {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const dataProtect = await resProtect.json();
  console.log("Protected Route Response:", dataProtect);
}
test();
