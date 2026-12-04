// Usage: npm run seed
// Demo gari (chobi shoho) database e rakhe — admin account er nam e post hoy.
// Bar bar chalano safe:
//   • notun gari na thakle add kore (sob chobi shoho)
//   • age theke thakle dam/tottho update kore
//   • REMOVED list er gari (aage chilo, ekhon bad) muche fele — bikri howa gulo chara
// Dam: Bangladesh er reconditioned bazar (dealer/listing site) dekhe kachakachi dhora.
// Chobir credit: seed/CREDITS.md
import "dotenv/config";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { connectTODatabase } from "../lib/db.js";
import { migrate } from "../lib/migrate.js";
import { createCar, deleteCar } from "../lib/carService.js";
import { UPLOAD_DIR } from "../middleware/upload.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const IMAGES = path.join(here, "..", "seed", "images");

const CARS = [
  // ---------- Bangladesh er jonopriyo Japanese reconditioned ----------
  { images: ["toyota-axio-1", "toyota-axio-2"], name: "Toyota Corolla Axio Hybrid G 2018", brand: "Toyota",
    model: "Corolla Axio Hybrid G", year: 2018, price: 2250000, mileage: 38000, fuel_type: "Hybrid",
    transmission: "Automatic", body_type: "Sedan", car_condition: "Reconditioned", color: "Pearl White",
    location: "Dhaka", featured: true,
    description: "Bangladesh's favourite family sedan. 1.5L hybrid, 25+ km/l in city traffic, auction grade 4.5. Push start, smart key, LED headlights and Toyota Safety Sense. Perfect for daily Dhaka commute." },
  { images: ["toyota-allion-1", "toyota-allion-2"], name: "Toyota Allion A15 G Plus 2017", brand: "Toyota",
    model: "Allion A15 G Plus", year: 2017, price: 2750000, mileage: 46000, fuel_type: "Petrol",
    transmission: "Automatic", body_type: "Sedan", car_condition: "Reconditioned", color: "Light Blue Metallic",
    location: "Chattogram", featured: false,
    description: "Spacious and reliable 1.5L Allion with G Plus package — alloy wheels, fog lamps, chrome grille and comfortable rear seats. Low maintenance and strong resale value." },
  { images: ["toyota-premio-1", "toyota-premio-2"], name: "Toyota Premio F EX Package 2019", brand: "Toyota",
    model: "Premio F EX Package", year: 2019, price: 3850000, mileage: 24000, fuel_type: "Petrol",
    transmission: "Automatic", body_type: "Sedan", car_condition: "Reconditioned", color: "Dark Red Mica",
    location: "Dhaka", featured: true,
    description: "Facelift Premio in a rich dark red. EX package with LED projector headlights, leather-style seats, rear camera and Toyota Safety Sense. Grade 4.5, mint interior." },
  { images: ["toyota-corolla-1", "toyota-corolla-2", "toyota-corolla-3"], name: "Toyota Corolla Hybrid WxB 2020",
    brand: "Toyota", model: "Corolla Hybrid WxB", year: 2020, price: 3200000, mileage: 30000, fuel_type: "Hybrid",
    transmission: "Automatic", body_type: "Sedan", car_condition: "Reconditioned", color: "Super White",
    location: "Sylhet", featured: true,
    description: "New-generation Corolla sedan on the TNGA platform. Sporty WxB package, adaptive cruise control, lane assist, 8-inch display with Apple CarPlay. Excellent fuel economy." },
  { images: ["toyota-noah-1", "toyota-noah-2"], name: "Toyota Noah Si Hybrid 2020", brand: "Toyota",
    model: "Noah Si Hybrid", year: 2020, price: 3500000, mileage: 41000, fuel_type: "Hybrid",
    transmission: "Automatic", body_type: "Microbus", car_condition: "Reconditioned", color: "Black",
    location: "Dhaka", featured: true,
    description: "7/8-seater family microbus. Dual power sliding doors, Si aero body kit, rear AC and hybrid economy. Ideal for big families and long trips to the village." },
  { images: ["honda-vezel-1"], name: "Honda Vezel e:HEV Z 2021", brand: "Honda", model: "Vezel e:HEV Z",
    year: 2021, price: 3800000, mileage: 18000, fuel_type: "Hybrid", transmission: "Automatic", body_type: "SUV",
    car_condition: "Reconditioned", color: "Crystal Black Pearl", location: "Dhaka", featured: false,
    description: "All-new Vezel with Honda's two-motor e:HEV hybrid. Honda Sensing, panoramic-style cabin, wireless charger and roomy rear seats. A stylish compact SUV for the city." },
  { images: ["toyota-harrier-1", "toyota-harrier-2"], name: "Toyota Harrier Hybrid G 2020", brand: "Toyota",
    model: "Harrier Hybrid G", year: 2020, price: 7800000, mileage: 21000, fuel_type: "Hybrid",
    transmission: "Automatic", body_type: "SUV", car_condition: "Reconditioned", color: "White Pearl",
    location: "Dhaka", featured: true,
    description: "Fourth-generation Harrier — premium coupe-SUV styling with a 2.5L hybrid. Digital rear-view mirror, 12.3-inch display, JBL-ready dashboard and soft leather trim." },

  // ---------- Age thekei chilo, dam bazar onujayi update ----------
  { images: ["toyota-camry"], name: "Toyota Camry Hybrid 2019", brand: "Toyota", model: "Camry Hybrid G",
    year: 2019, price: 5600000, mileage: 32000, fuel_type: "Hybrid", transmission: "Automatic", body_type: "Sedan",
    car_condition: "Reconditioned", color: "Grey", location: "Dhaka", featured: false,
    description: "Japanese reconditioned Camry Hybrid with 4.5 auction grade. Push start, smart key, lane assist and adaptive cruise. Fuel efficient (18-20 km/l in city) and very comfortable for long drives." },
  { images: ["honda-crv"], name: "Honda CR-V EX 2017", brand: "Honda", model: "CR-V EX", year: 2017,
    price: 4000000, mileage: 58000, fuel_type: "Petrol", transmission: "Automatic", body_type: "SUV",
    car_condition: "Used", color: "White", location: "Chattogram", featured: false,
    description: "Single-owner CR-V, fully maintained at authorised service centre. Sunroof, reverse camera, 7 airbags. New tyres and battery. Papers up to date." },
  { images: ["mercedes-c-class"], name: "Mercedes-Benz C200 2019", brand: "Mercedes-Benz", model: "C200 AMG Line",
    year: 2019, price: 7800000, mileage: 27000, fuel_type: "Petrol", transmission: "Automatic", body_type: "Sedan",
    car_condition: "Reconditioned", color: "White", location: "Dhaka", featured: true,
    description: "AMG Line C200 with panoramic sunroof, 64-colour ambient lighting and Burmester sound. Auction grade 4.5B, mint condition." },
  { images: ["bmw-5-series"], name: "BMW 520d M Sport 2016", brand: "BMW", model: "520d M Sport", year: 2016,
    price: 5800000, mileage: 67000, fuel_type: "Diesel", transmission: "Automatic", body_type: "Sedan",
    car_condition: "Used", color: "Dark Blue", location: "Dhaka", featured: false,
    description: "Executive sedan with M Sport package, head-up display, leather seats with memory. Full BMW service history." },

  // ---------- Bangladesh e paowa jay emon dami gari ----------
  { images: ["lexus-rx"], name: "Lexus RX 350h F Sport 2023", brand: "Lexus", model: "RX 350h F Sport", year: 2023,
    price: 19500000, mileage: 9000, fuel_type: "Hybrid", transmission: "Automatic", body_type: "SUV",
    car_condition: "Reconditioned", color: "Sonic Quartz White", location: "Dhaka", featured: true,
    description: "Brand-new generation RX in F Sport trim. Mark Levinson audio, 14-inch touchscreen, head-up display and adaptive suspension. Almost new, under 10,000 km." },
  { images: ["toyota-prado-1", "toyota-prado-2"], name: "Toyota Land Cruiser Prado VX 2018", brand: "Toyota",
    model: "Land Cruiser Prado VX", year: 2018, price: 12500000, mileage: 52000, fuel_type: "Diesel",
    transmission: "Automatic", body_type: "SUV", car_condition: "Used", color: "Crystal Pearl White",
    location: "Chattogram", featured: true,
    description: "The go-anywhere Prado. 2.8L turbo diesel, full-time 4WD, 7 seats, sunroof and multi-terrain monitor. Built for Bangladesh's highways and hill tracts alike." },
  { images: ["lexus-lx570"], name: "Lexus LX 570 2019", brand: "Lexus", model: "LX 570", year: 2019,
    price: 27500000, mileage: 32000, fuel_type: "Petrol", transmission: "Automatic", body_type: "SUV",
    car_condition: "Used", color: "White", location: "Dhaka", featured: false,
    description: "Flagship 5.7L V8 Lexus with spindle grille, Mark Levinson audio, rear entertainment, cool box and adaptive air suspension. Top-of-the-line luxury SUV." },
  { images: ["range-rover-sport"], name: "Range Rover Sport HSE 2018", brand: "Land Rover",
    model: "Range Rover Sport HSE", year: 2018, price: 22000000, mileage: 39000, fuel_type: "Diesel",
    transmission: "Automatic", body_type: "SUV", car_condition: "Used", color: "Black", location: "Dhaka",
    featured: false,
    description: "Luxury SUV with air suspension, Meridian audio, heated and cooled seats. Black-on-black, recently serviced." },
  { images: ["porsche-panamera"], name: "Porsche Panamera 4 2020", brand: "Porsche", model: "Panamera 4", year: 2020,
    price: 29000000, mileage: 22000, fuel_type: "Petrol", transmission: "Automatic", body_type: "Sedan",
    car_condition: "Used", color: "Black", location: "Dhaka", featured: false,
    description: "Four-door sports luxury. Sport Chrono, rear-axle steering, panoramic roof. Porsche service history." },
];

// Age seed e chilo, kintu Bangladesh e prae paowa jay na — tai bad.
const REMOVED = [
  "Volkswagen Polo Comfortline 2018", "Nissan Juke N-Design 2020", "Volkswagen Beetle Classic 1972",
  "Ford Expedition Limited 2019", "Tesla Model 3 Long Range 2021", "BMW 430i Coupe 2018", "Ford Mustang GT 2019",
  "Chevrolet Camaro SS 2017", "Audi RS6 Avant 2017", "BMW M4 Competition 2016", "BMW M5 Competition 2020",
  "Jaguar F-Type R 2019", "Mercedes-AMG GT R 2019", "McLaren 720S Performance 2019",
  "Lamborghini Huracán LP580-2 2018", "Ferrari 458 Speciale 2015",
];

const FIELDS = ["brand", "model", "year", "price", "mileage", "fuel_type", "transmission", "body_type",
  "car_condition", "color", "location", "description", "featured"];

const run = async () => {
  await migrate();
  const db = await connectTODatabase();

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const [[owner]] = email
    ? await db.query("SELECT id FROM users WHERE email = ?", [email])
    : await db.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1");
  if (!owner) {
    console.error("❌ No admin account found. Set ADMIN_EMAIL / ADMIN_PASSWORD in .env first.");
    process.exit(1);
  }

  let removed = 0;
  let keptSold = 0;
  for (const name of REMOVED) {
    const [rows] = await db.query("SELECT id, sold FROM cars WHERE name = ? AND user_id = ?", [name, owner.id]);
    for (const r of rows) {
      if (r.sold) { keptSold++; continue; } // keu kine thakle tar record nosto kori na
      await deleteCar(r.id, owner.id, { asAdmin: true });
      removed++;
    }
  }

  let added = 0;
  let updated = 0;
  for (const car of CARS) {
    const [[exists]] = await db.query("SELECT id FROM cars WHERE name = ?", [car.name]);
    if (exists) {
      await db.query(`UPDATE cars SET ${FIELDS.map((f) => `${f} = ?`).join(", ")} WHERE id = ?`,
        [...FIELDS.map((f) => car[f]), exists.id]);
      updated++;
      continue;
    }
    // Chobi uploads folder e copy kori (notun nam e), tarpor gari banai.
    const filenames = [];
    for (const img of car.images) {
      const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
      await fs.copyFile(path.join(IMAGES, `${img}.webp`), path.join(UPLOAD_DIR, filename));
      filenames.push(filename);
    }
    const { images: _images, featured, ...value } = car;
    await createCar(owner.id, value, filenames, { featured });
    added++;
  }
  console.log(
    `✅ Seed done: ${added} added, ${updated} updated, ${removed} removed` +
      (keptSold ? `, ${keptSold} sold car(s) kept` : ""),
  );
  await db.end();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
