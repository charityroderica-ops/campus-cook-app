// --- 1. LOAD DATA SAAT HALAMAN DIBUKA ---
document.addEventListener('DOMContentLoaded', () => {
  loadUserInventory();
  setupIngredientButtons(); // Tambahan: Biar tombol bisa diklik
});

let isInventoryLoading = false;

async function loadUserInventory() {
  if (isInventoryLoading) return;
  isInventoryLoading = true;

  const user = JSON.parse(localStorage.getItem('user'));
  if (!user || !user.id) {
    isInventoryLoading = false;
    return;
  }

  try {
    if (typeof S !== "undefined") S.ings = []; // KOSONGKAN STATE
    
    // SAPU BERSIH RAK KULKAS (Biar nggak duplikat di layar)
    for (let i = 1; i <= 3; i++) {
      const shelf = document.getElementById('shelf' + i);
      if (shelf) shelf.innerHTML = '';
    }

    const response = await fetch(`/api/inventory/${user.id}`);
    const items = await response.json();
    console.log(`LOG: Nemu ${items.length} barang di kulkas kamu.`);

    const pantryList = document.querySelector('#pantryList');
    if (pantryList) pantryList.innerHTML = '';

    items.forEach(item => {
      console.log(`LOG: Merestore ${item.name} ke rak ${item.shelf}`);
      renderStoredItem(item.name, item.emoji, item.calories, item.protein, item.carbs, item.fat, item.shelf);
    });

    console.log("Kulkas berhasil dimuat dari database!");
  } catch (error) {
    console.error("Gagal load kulkas:", error);
  } finally {
    isInventoryLoading = false;
  }
}

// --- 2. SETUP KLIK BAHAN (PENTING!) ---
function setupIngredientButtons() {
  const buttons = document.querySelectorAll('.ingredient-btn');

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-name'); 
      const emoji = btn.getAttribute('data-emoji');
      const shelf = typeof S !== "undefined" ? S.shelf : 1; // Ambil rak yang lagi aktif

      // Simpan ke UI
      renderStoredItem(name, emoji, 0, 0, 0, 0, shelf);

      // Simpan ke Database
      saveIngredientToDB({ name, emoji, shelf });
    });
  });
}

async function saveIngredientToDB(ing) {
  const userStr = localStorage.getItem('user');
  if (!userStr) return;
  const user = JSON.parse(userStr);

  try {
    await fetch('/api/inventory/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        name: ing.name,
        emoji: ing.emoji,
        calories: ing.cal || 0,
        protein: ing.pro || 0,
        carbs: ing.car || 0,
        fat: ing.fat || 0,
        shelf: ing.shelf || 1
      })
    });
  } catch (error) {
    console.error("Gagal simpan ke database:", error);
  }
}

// --- 3. FUNGSI GENERATE RESEP ---
async function generateRecipeWithAI(ingredients) {
  const user = JSON.parse(localStorage.getItem('user'));
  const userAllergies = user?.allergies || "none"; 

  try {
    const response = await fetch('/api/recipe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ingredients: ingredients,
        allergies: [userAllergies]
      })
    });

    const data = await response.json();
    const formattedData = {
      name: data.name,
      about: data.desc,
      tools: data.tools,
      how: data.steps,
      tag: data.cost
    };

    displayRecipeCard(formattedData);
  } catch (err) {
    console.error("AI Error:", err);
    alert("Gagal terhubung ke server.");
  }
}

function renderStoredItem(name, emoji, cal, pro, car, fat, shelf) {
  if (typeof S !== "undefined") {
    const isDuplicate = S.ings.some(i => i.name === name.toUpperCase());
    if (isDuplicate) return;

    const ing = {
        id: Date.now() + Math.random(),
        name: name.toUpperCase(),
        emoji: emoji || "🍲",
        shelf: shelf || 1, // Sekarang pakai data rak yang bener!
        daysLeft: 7, 
        cal: cal || 0,
        pro: pro || 0,
        car: car || 0,
        fat: fat || 0
    };
    S.ings.push(ing);
    renderIng(ing); 
  }
}