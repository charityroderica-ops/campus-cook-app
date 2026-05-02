async function handleSignup() {
    // 1. Ambil data berdasarkan ID yang ada di HTML kamu
    const firstName = document.getElementById('signupFirst').value;
    const lastName = document.getElementById('signupLast').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPass').value;
    const confirmPass = document.getElementById('signupConfirm').value;

    // Ambil kotak pesan error/success (jika ada)
    const errorBox = document.getElementById('signupError');
    const successBox = document.getElementById('signupSuccess');

    // 2. Validasi sederhana
    if (!firstName || !email || !password) {
        alert("Semua kolom harus diisi ya!");
        return;
    }

    if (password !== confirmPass) {
        alert("Password dan Confirm Password nggak cocok, nih.");
        return;
    }

    // Gabungkan nama
    const fullName = `${firstName} ${lastName}`.trim();

    try {
        // 3. Kirim ke backend (server.js)
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fullName: fullName,
                email: email,
                password: password,
                allergies: 'None' // Default karena di HTML belum ada input alergi
            })
        });

        const data = await response.json();

        if (data.success) {
            alert("Registrasi Berhasil! ✨ Silakan login.");
            goTo('pageLogin'); // Fungsi untuk pindah ke tampilan login
        } else {
            alert("Gagal: " + data.message);
        }

    } catch (error) {
        console.error("Error:", error);
        alert("Aduh, servernya belum nyala atau ada error. Cek terminal ya!");
    }
}