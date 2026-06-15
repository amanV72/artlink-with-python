async function testUpdate() {
  try {
    // 1. Get token
    const tokenRes = await fetch('http://localhost:8440/realms/artlink-app/protocol/openid-connect/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'password',
        client_id: 'oauth2-artlink-pkce',
        username: 'savvy',
        password: 'password'
      }),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    const tokenData = await tokenRes.json();
    const token = tokenData.access_token;
    
    // 2. Decode token to get sub (keycloak ID)
    const payloadBase64 = token.split('.')[1];
    const payload = JSON.parse(Buffer.from(payloadBase64, 'base64').toString());
    const keycloakId = payload.sub;
    
    // 3. Get User Profile from backend to find DB id
    const profileRes = await fetch(`http://localhost:8080/api/users/username/savvy`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const profileData = await profileRes.json();
    const userDbId = profileData.id;
    console.log("Found User DB ID:", userDbId);
    
    // 4. Try updating
    const updateRes = await fetch(`http://localhost:8080/api/users/${userDbId}`, {
      method: 'PUT',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-User-ID': keycloakId
      },
      body: JSON.stringify({
        categoryId: 1,
        fullName: "Savvy Artist",
        bio: "Test bio from node",
        portfolioUrl: "http://savvy.art",
        skillsList: ["Photoshop", "Figma"],
        profilePicture: null
      })
    });
    
    if (!updateRes.ok) {
      console.log("Update Failed:", updateRes.status, await updateRes.text());
    } else {
      console.log("Update Success:", await updateRes.json());
    }
  } catch (err) {
    console.error("Error:", err);
  }
}

testUpdate();
