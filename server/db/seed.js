/* ===== AgriMart — Database Seed Script ===== */
const bcrypt = require('bcryptjs');
const { getDB, initDB } = require('./init');

function seedDB() {
    initDB(); // Ensure tables exist
    const db = getDB();

    // Check if already seeded
    const count = db.prepare('SELECT COUNT(*) as c FROM products').get();
    if (count.c > 0) {
        console.log('Database already has data. Skipping seed.');
        return;
    }

    console.log('Seeding database...');

    // ===== Users =====
    const adminPass = bcrypt.hashSync('admin123', 10);
    const sellerPass = bcrypt.hashSync('seller123', 10);
    const customerPass = bcrypt.hashSync('customer123', 10);

    db.prepare(`INSERT INTO profiles (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)`)
      .run('Administrator', 'admin@agrimart.in', '18001234567', adminPass, 'admin');
    db.prepare(`INSERT INTO profiles (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)`)
      .run('GreenGrow Agro', 'seller@agrimart.in', '9876543210', sellerPass, 'seller');
    db.prepare(`INSERT INTO profiles (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)`)
      .run('Test Customer', 'customer@agrimart.in', '9876501234', customerPass, 'customer');
    db.prepare(`INSERT INTO profiles (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)`)
      .run('EarthGold Organics', 'earthgold@agrimart.in', '9876512345', sellerPass, 'seller');

    // ===== Sellers =====
    db.prepare(`INSERT INTO sellers (user_id, business_name, description, phone, address, gst_number, verification_status) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(2, 'GreenGrow Agro', 'Leading supplier of high-quality hybrid seeds', '9876543210', 'Pune, Maharashtra', '27ABCDE1234F1Z5', 'verified');
    db.prepare(`INSERT INTO sellers (user_id, business_name, description, phone, address, gst_number, verification_status) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(4, 'EarthGold Organics', 'Premium organic agricultural products', '9876512345', 'Bengaluru, Karnataka', '29FGHIJ6789K2Z1', 'verified');

    // ===== Categories =====
    const categories = [
        ['Seeds', 'seeds', 'High-yield & hybrid seeds', '🌱'],
        ['Fertilizers', 'fertilizers', 'Nutrient-rich fertilizers', '🧪'],
        ['Crop Protection', 'crop-protection', 'Pesticides & fungicides', '🛡️'],
        ['Farming Tools', 'farming-tools', 'Hand tools & equipment', '🔧'],
        ['Irrigation', 'irrigation', 'Drip & sprinkler systems', '💧'],
        ['Machinery', 'machinery', 'Farm machinery & parts', '🚜'],
        ['Organic Products', 'organic', 'Certified organic inputs', '🌿'],
        ['Gardening', 'gardening', 'Home garden supplies', '🪴']
    ];
    const catInsert = db.prepare('INSERT INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)');
    categories.forEach(c => catInsert.run(...c));

    // ===== Products =====
    const products = [
        [1,1,'High Yield Rice Seeds (Hybrid)','high-yield-rice-seeds','Premium hybrid rice seeds with 95% germination rate. High-yielding variety resistant to common diseases.','GreenGrow Seeds',480,650,120,'5 kg bag','5 kg','Rice','Rice, Paddy','Direct seeded / Transplanted','20-25 kg per acre','Hybrid F1 variety, 95% germination','ISTA Certified','GreenGrow Seeds Pvt Ltd',1,1,'🌾','{"Variety":"Hybrid F1","Germination":"95%","Purity":"98%","Pack Size":"5 kg"}','Sow in prepared nursery beds or directly in main field.','High yield potential (25-30% more), disease resistant, uniform maturity'],
        [2,7,'Organic Vermicompost','organic-vermicompost','100% pure organic vermicompost rich in NPK, micronutrients, and beneficial microbes.','EarthGold',320,450,200,'10 kg bag','10 kg','All Crops','Vegetables, Fruits, Cereals, Pulses','Soil application / Top dressing','200-500 kg per acre','NPK 2-1-1, Microbes, Humic Acid','NPOP Organic Certified','EarthGold Organics Pvt Ltd',1,1,'🟤','{"Type":"Vermicompost","NPK":"2-1-1","Organic Matter":">60%","Pack Size":"10 kg"}','Apply as basal dose before sowing or as top dressing.','Improves soil fertility, enhances water retention, promotes microbial activity'],
        [2,2,'NPK 19-19-19 Water Soluble Fertilizer','npk-19-19-19-fertilizer','Balanced NPK water-soluble fertilizer providing equal amounts of nitrogen, phosphorus, and potassium.','NutriGrow',850,1100,85,'5 kg pack','5 kg','All Crops','Vegetables, Fruits, Cereals','Foliar spray / Drip irrigation','5-10 g per litre water','Nitrogen 19%, Phosphorus 19%, Potassium 19%','FCO Approved','NutriGrow Industries Ltd',0,1,'🧪','{"Nitrogen":"19%","Phosphorus":"19%","Potassium":"19%","Solubility":"100%"}','Dissolve 5-10g per litre of water for foliar spray.','Balanced nutrition, quick absorption, improves yield quality'],
        [1,5,'Drip Irrigation Kit (1 Acre)','drip-irrigation-kit-1-acre','Complete drip irrigation kit for 1 acre. Saves up to 60% water.','AquaFlow',12500,18000,30,'Complete Kit','1 Unit','All Crops','Vegetables, Fruits, Cotton','Surface drip installation','As per crop requirement','Main line, laterals, drippers, filters','ISO 9001','AquaFlow Systems Pvt Ltd',0,0,'💧','{"Coverage":"1 Acre","Dripper Spacing":"30-60 cm","Flow Rate":"4 LPH","Warranty":"2 Years"}','Install main line along field length. Connect laterals.','Saves 50-60% water, improves fertilizer efficiency, increases yield 20-30%'],
        [1,6,'Manual Seed Drill (9 Row)','manual-seed-drill-9-row','9-row manual seed drill for precise seed sowing with adjustable row spacing.','FarmTech',8500,12000,18,'1 Unit','1 Unit','All Crops','Wheat, Rice, Pulses, Oilseeds','Seed sowing in prepared field','Adjustable seed rate','Mild steel frame, aluminum seed boxes','ISI Marked','FarmTech Machinery Pvt Ltd',0,0,'🚜','{"Rows":"9","Row Spacing":"Adjustable 20-30 cm","Material":"Mild Steel","Weight":"22 kg"}','Adjust row spacing and seed depth as per crop.','Uniform seed placement, saves 70% labor time, adjustable seed rate'],
        [1,1,'Vegetable Seeds Combo Pack (12 Varieties)','vegetable-seeds-combo-pack','Complete vegetable garden combo with 12 varieties of hybrid seeds.','GardenJoy',399,599,150,'12 packets','12 x 2g packets','Vegetables','Tomato, Brinjal, Chilli, Okra, Cucumber','Nursery / Direct sowing','As per variety','12 hybrid vegetable seed packets','NPOP Certified','GardenJoy Seeds Pvt Ltd',1,1,'🥬','{"Varieties":"12","Seed Type":"Hybrid","Germination":"85%+","Shelf Life":"2 Years"}','Sow in nursery trays or directly in garden beds.','12 varieties in one pack, high germination, organic seeds'],
        [2,3,'Neem-Based Organic Pesticide (Azadirachtin)','neem-organic-pesticide','Organic neem-based pesticide containing Azadirachtin 0.3%. Effective against wide range of pests.','BioGuard',450,600,95,'1 Litre','1 Litre','All Crops','Vegetables, Fruits, Cereals, Pulses','Foliar spray','2-3 ml per litre water','Azadirachtin 0.3% EC','NPOP & CIBRC Approved','EarthGold Organics Pvt Ltd',1,0,'🍃','{"Active Ingredient":"Azadirachtin 0.3%","Formulation":"EC","Shelf Life":"2 Years"}','Mix 2-3 ml per litre of water. Spray on both sides of leaves.','Organic & eco-friendly, broad-spectrum pest control, safe for beneficial insects'],
        [1,4,'Garden Sprayer (5 Litre)','garden-sprayer-5-litre','Manual pressure garden sprayer with 5 litre capacity and adjustable brass nozzle.','SprayPro',650,950,110,'1 Unit','1 Unit','All Crops','All crops & gardens','Spraying pesticides, fertilizers','5 litre capacity','HDPE tank, brass nozzle, adjustable wand','ISI Marked','SprayPro Tools Pvt Ltd',0,1,'🚿','{"Capacity":"5 Litres","Material":"HDPE","Nozzle":"Brass Adjustable","Pressure":"1.5-4 bar"}','Fill tank, pump handle to build pressure, adjust nozzle.','Durable construction, adjustable spray pattern, comfortable to use'],
        [1,4,'Agricultural Hand Cultivator','hand-cultivator','Premium hand cultivator for weeding, soil loosening, and aeration with forged steel tines.','FarmTech',350,550,75,'1 Unit','1 Unit','All Crops','All crops','Weeding, soil loosening, aeration','Manual operation','Forged steel head, wooden handle','ISI Marked','FarmTech Machinery Pvt Ltd',0,0,'🛠️','{"Material":"Forged Steel","Tines":"5","Handle":"Wooden","Length":"30 cm"}','Use for removing weeds between plants, loosening soil.','Durable forged steel, ergonomic design, multi-purpose use'],
        [2,7,'Organic Soil Conditioner (Biochar)','organic-soil-conditioner-biochar','Premium organic soil conditioner made from biochar and compost. Improves soil structure.','EarthGold',550,750,60,'10 kg bag','10 kg','All Crops','All crops, especially degraded soils','Soil application','100-200 kg per acre','Biochar 80%, Compost 15%, Microbes 5%','NPOP Organic Certified','EarthGold Organics Pvt Ltd',1,0,'⚫','{"Biochar Content":"80%","pH":"7.5-8.5","Water Holding":"+40%","Pack Size":"10 kg"}','Apply 100-200 kg per acre and mix with top soil.','Improves soil structure, increases water retention 40%, sequesters carbon'],
        [1,6,'Tractor Mounted Rotary Tiller (7 Feet)','tractor-rotary-tiller-7ft','Heavy-duty tractor mounted rotary tiller, 7 feet working width with boron steel blades.','FarmTech',45000,58000,8,'1 Unit','1 Unit','All Crops','All field crops','Primary & secondary tillage','Tractor PTO operated','Boron steel blades, heavy duty gearbox','ISI Marked','FarmTech Machinery Pvt Ltd',0,0,'🚜','{"Working Width":"7 Feet","Blades":"42 L-Type","Tractor HP":"35-50 HP","Warranty":"2 Years"}','Attach to tractor 3-point linkage, connect PTO shaft.','Superior soil pulverization, reduces tillage passes, saves fuel'],
        [2,7,'Organic Compost (Cow Dung Based)','organic-compost-cow-dung','Well-decomposed organic compost made from cow dung enriched with beneficial microbial cultures.','EarthGold',250,350,180,'15 kg bag','15 kg','All Crops','All crops','Soil application / Basal dose','500-1000 kg per acre','Composted cow dung 90%, microbial culture 10%','NPOP Organic Certified','EarthGold Organics Pvt Ltd',1,1,'💩','{"Organic Matter":">70%","NPK":"1-0.5-0.5","Moisture":"25-30%","Pack Size":"15 kg"}','Apply as basal dose before sowing. Mix thoroughly with soil.','Improves soil structure, rich in nutrients, safe for all crops']
    ];

    const prodInsert = db.prepare(`INSERT INTO products (
        seller_id, category_id, name, slug, description, brand, price, mrp, stock_quantity,
        unit, pack_size, crop_type, suitable_crops, application_method, dosage, composition,
        certification, manufacturer, is_organic, is_bestseller, emoji, specifications,
        usage_instructions, benefits
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);

    products.forEach(p => prodInsert.run(...p));

    // ===== Coupons =====
    const coupons = [
        ['AGRI10', '10% off on orders above ₹500', 'percent', 10, 500, 200, null, '2027-12-31'],
        ['FARM20', '20% off on orders above ₹2000', 'percent', 20, 2000, 500, null, '2027-12-31'],
        ['FLAT100', 'Flat ₹100 off on orders above ₹1000', 'flat', 100, 1000, 100, null, '2027-12-31'],
        ['ORGANIC15', '15% off on organic products', 'percent', 15, 800, 300, null, '2027-12-31']
    ];
    const couponInsert = db.prepare('INSERT INTO coupons (code, description, discount_type, discount_value, minimum_order, maximum_discount, seller_id, expiry_date) VALUES (?,?,?,?,?,?,?,?)');
    coupons.forEach(c => couponInsert.run(...c));

    // ===== Reviews =====
    const reviews = [
        [3, 1, 5, 'Excellent seed quality! Got 30% more yield than last year. Germination rate was very high.'],
        [3, 2, 5, 'Best vermicompost I have used. My vegetable garden is thriving. Very rich and pure.'],
        [3, 3, 4, 'Good quality NPK. Dissolves easily in water. Results visible in 2 weeks. Worth the price.'],
        [3, 4, 5, 'Complete drip kit with all accessories. Installation was straightforward. Water saving is significant.'],
        [3, 6, 5, 'Amazing variety pack! All 12 varieties germinated well. Perfect for my kitchen garden.'],
        [3, 7, 4, 'Effective against most pests. Organic and safe. Slightly expensive but worth it.']
    ];
    const reviewInsert = db.prepare('INSERT INTO reviews (user_id, product_id, rating, review) VALUES (?,?,?,?)');
    reviews.forEach(r => reviewInsert.run(...r));

    console.log('✓ Database seeded successfully!');
    console.log('  Demo accounts:');
    console.log('    Admin:   admin@agrimart.in / admin123');
    console.log('    Seller:  seller@agrimart.in / seller123');
    console.log('    Customer: customer@agrimart.in / customer123');
}

// Run seed if called directly
if (require.main === module) {
    seedDB();
    process.exit(0);
}

module.exports = { seedDB };
