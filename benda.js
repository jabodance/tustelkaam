// Daftar 42 benda Tustelkaam (dari konsep-tustelkaam.md) + kalimat Inggris
// yang dibaca model. Model CLIP hanya paham bahasa Inggris, jadi tiap benda
// punya satu atau lebih "prompt". Kalau satu benda sering gagal di uji,
// coba ubah prompt-nya di sini dulu sebelum mencoretnya dari daftar.

export const BENDA = [
  // Tempat
  { id: "tempat parkir", grup: "Tempat", prompt: ["a parking lot with parked vehicles", "rows of parked motorcycles"] },
  { id: "pasar", grup: "Tempat", prompt: ["a traditional market with stalls", "a street market with vendors"] },
  { id: "masjid", grup: "Tempat", prompt: ["a mosque", "a mosque dome and minaret"] },
  { id: "sawah", grup: "Tempat", prompt: ["a rice paddy field"] },
  { id: "pantai", grup: "Tempat", prompt: ["a beach with sea waves"] },
  { id: "jembatan", grup: "Tempat", prompt: ["a bridge"] },
  { id: "tangga", grup: "Tempat", prompt: ["a staircase", "stairs"] },
  { id: "dapur", grup: "Tempat", prompt: ["a kitchen", "a kitchen with a stove and pans"] },
  { id: "ruang kelas", grup: "Tempat", prompt: ["a classroom with desks and a blackboard"] },
  { id: "halte bus", grup: "Tempat", prompt: ["a bus stop shelter"] },
  { id: "rel kereta", grup: "Tempat", prompt: ["railroad tracks"] },
  { id: "taman bermain", grup: "Tempat", prompt: ["a playground with swings and a slide"] },
  { id: "jalan raya", grup: "Tempat", prompt: ["a road with traffic", "a city street"] },
  { id: "lapangan", grup: "Tempat", prompt: ["a grass sports field", "an open field"] },
  { id: "toko kelontong", grup: "Tempat", prompt: ["a small grocery shop", "a small roadside kiosk selling snacks"] },
  { id: "kolam", grup: "Tempat", prompt: ["a pond"] },

  // Benda
  { id: "sepeda motor", grup: "Benda", prompt: ["a motorcycle", "a motor scooter"] },
  { id: "sepeda", grup: "Benda", prompt: ["a bicycle"] },
  { id: "payung", grup: "Benda", prompt: ["an umbrella"] },
  { id: "jam", grup: "Benda", prompt: ["a wall clock", "a wristwatch"] },
  { id: "sepatu", grup: "Benda", prompt: ["a pair of shoes", "sandals"] },
  { id: "kursi", grup: "Benda", prompt: ["a chair", "a bench"] },
  { id: "botol", grup: "Benda", prompt: ["a bottle"] },
  { id: "cangkir", grup: "Benda", prompt: ["a cup", "a drinking glass"] },
  { id: "buku", grup: "Benda", prompt: ["a book"] },
  { id: "lampu", grup: "Benda", prompt: ["a lamp", "a light bulb"] },
  { id: "pintu", grup: "Benda", prompt: ["a door"] },
  { id: "jendela", grup: "Benda", prompt: ["a window"] },
  { id: "tas", grup: "Benda", prompt: ["a bag", "a backpack"] },
  { id: "lampu lalu lintas", grup: "Benda", prompt: ["a traffic light"] },
  { id: "bola", grup: "Benda", prompt: ["a ball", "a soccer ball"] },

  // Alam
  { id: "pohon", grup: "Alam", prompt: ["a tree"] },
  { id: "bunga", grup: "Alam", prompt: ["a flower", "flowers"] },
  { id: "langit berawan", grup: "Alam", prompt: ["a sky with clouds"] },
  { id: "matahari terbenam", grup: "Alam", prompt: ["a sunset", "an orange sky at dusk"] },
  { id: "gunung", grup: "Alam", prompt: ["a mountain"] },
  { id: "bulan", grup: "Alam", prompt: ["the moon in the night sky"] },
  { id: "bintang", grup: "Alam", prompt: ["stars in the night sky"] },

  // Hewan
  { id: "kucing", grup: "Hewan", prompt: ["a cat"] },
  { id: "anjing", grup: "Hewan", prompt: ["a dog"] },
  { id: "burung", grup: "Hewan", prompt: ["a bird"] },
  { id: "ayam", grup: "Hewan", prompt: ["a chicken", "a rooster"] },
];

// Pengalih: hal yang BUKAN benda Tustelkaam, supaya model punya pilihan lain
// selain memaksa semua gambar masuk ke salah satu dari 42 benda.
// Rana tidak pernah menyala untuk pengalih.
export const PENGALIH = [
  { id: "wajah orang", prompt: ["a person's face", "a selfie"] },
  { id: "orang", prompt: ["a person", "people"] },
  { id: "tangan", prompt: ["a hand"] },
  { id: "lantai", prompt: ["a floor"] },
  { id: "dinding", prompt: ["a blank wall"] },
  { id: "langit-langit", prompt: ["a ceiling"] },
  { id: "layar", prompt: ["a computer screen", "a phone screen", "a television"] },
  { id: "papan ketik", prompt: ["a keyboard"] },
  { id: "meja", prompt: ["a table", "a desk"] },
  { id: "kasur", prompt: ["a bed"] },
  { id: "makanan", prompt: ["food on a plate"] },
  { id: "mobil", prompt: ["a car"] },
  { id: "gedung", prompt: ["a building", "a house"] },
  { id: "kertas bertulisan", prompt: ["a sheet of paper with text"] },
  { id: "gelap", prompt: ["a completely dark photo"] },
  { id: "buram", prompt: ["a blurry photo of nothing"] },
];

export const POLA_PROMPT = (x) => `a photo of ${x}`;
