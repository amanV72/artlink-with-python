async function test() {
  try {
    const res = await fetch('http://localhost:8081/api/users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        firstName: 'sao',
        lastName: 'jjj',
        username: 'uniquetest123',
        email: 'uniquetest123@gmail.com',
        password: '12345'
      })
    });
    const text = await res.text();
    console.log('Status:', res.status);
    console.log('Response:', text);
  } catch (err) {
    console.error('Error:', err.message);
  }
}
test();
