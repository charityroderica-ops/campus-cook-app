const loginForm = document.querySelector('#loginForm');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  // 1. Get user input
  const email = document.querySelector('#emailInput').value;
  const password = document.querySelector('#passwordInput').value;

  try {
    // 2. Kirim data ke backend MySQL kamu (bukan Firebase lagi)
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const result = await response.json();

    if (result.success) {
      // Success!
      console.log("Logged in as:", result.user.email);
      alert("Login Successful! Welcome to Campus Cook.");

      // SIMPAN DATA USER (Penting buat fitur Inventory!)
      localStorage.setItem('user', JSON.stringify({
        id: result.user.id,
        name: result.user.full_name,
        email: result.user.email,
        allergies: result.user.allergies
      }));

      // 3. Redirect ke halaman utama
      window.location.href = 'index.html';
    } else {
      // Handle login gagal (e.g., password salah di database)
      alert("Login Failed: " + result.message);
    }
  } catch (error) {
    console.error("Error connecting to server:", error);
    alert("Server is busy or not connected!");
  }
});