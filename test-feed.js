async function test() {
  try {
    const res = await fetch('http://localhost:8082/api/posts/feed', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-User-ID': 'user123'
      }
    });
    const text = await res.text();
    console.log('Status:', res.status);
    console.log('Response:', text);
  } catch (err) {
    console.error('Error:', err.message);
  }
}
test();
