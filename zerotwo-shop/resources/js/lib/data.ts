import type { Product, Category, Pattern, Review, Coupon, Settings, Banner, User, Order, LogEntry, Size, AdminRole, AdminSection, ProductLimit, PurchaseLimitsConfig, NavLinkT, Motto, HomeSection, ShipZone, LoginEvent, BackupDestination, BackupJob, BackupRun, BackupLimits } from './types'

/* ================= ADMIN RBAC ================= */
export const SECTION_LABELS: Record<AdminSection, string> = {
  overview: 'Overview',
  products: 'Products',
  categories: 'Categories & Teams',
  variations: 'Size Pricing',
  inventory: 'Inventory',
  limits: 'Cart & Purchase Limits',
  orders: 'Orders',
  customers: 'Customers',
  coupons: 'Coupons',
  banners: 'Banners & Homepage',
  reviews: 'Reviews',
  newsletter: 'Newsletter',
  shipping: 'Shipping',
  payments: 'Payments',
  settings: 'Store Settings',
  users: 'Admin Users',
  logs: 'Activity Logs',
  backups: 'Backup Management',
}

export const ADMIN_ROLES: { id: AdminRole; label: string; short: string; desc: string }[] = [
  { id: 'super_admin', label: 'Super Admin', short: 'SA', desc: 'Full control — including admin users, payments and store settings.' },
  { id: 'store_manager', label: 'Store Manager', short: 'SM', desc: 'Runs the day-to-day store: catalog, orders, pricing, shipping and settings.' },
  { id: 'product_manager', label: 'Product Manager', short: 'PM', desc: 'Owns the catalog: products, categories, size pricing and inventory.' },
  { id: 'order_manager', label: 'Order Manager', short: 'OM', desc: 'Processes orders, customers and shipping — no catalog or settings access.' },
  { id: 'content_editor', label: 'Content Editor', short: 'CE', desc: 'Curates the storefront: banners, homepage blocks, reviews and newsletter.' },
  { id: 'support_agent', label: 'Support Agent', short: 'SU', desc: 'Helps customers: view orders, manage customers, moderate reviews.' },
  { id: 'viewer', label: 'Viewer (read-only)', short: 'VR', desc: 'Dashboard visibility only — cannot change any data.' },
]

export const ROLE_PERMISSIONS: Record<AdminRole, AdminSection[]> = {
  super_admin: ['overview', 'products', 'categories', 'variations', 'inventory', 'limits', 'orders', 'customers', 'coupons', 'banners', 'reviews', 'newsletter', 'shipping', 'payments', 'settings', 'users', 'logs', 'backups'],
  store_manager: ['overview', 'products', 'categories', 'variations', 'inventory', 'limits', 'orders', 'customers', 'coupons', 'shipping', 'payments', 'settings', 'logs', 'backups'],
  product_manager: ['overview', 'products', 'categories', 'variations', 'inventory', 'logs'],
  order_manager: ['overview', 'orders', 'customers', 'shipping', 'logs'],
  content_editor: ['overview', 'banners', 'reviews', 'newsletter', 'logs'],
  support_agent: ['overview', 'orders', 'customers', 'reviews', 'logs'],
  viewer: ['overview'],
}

export const roleLabel = (r: string): string =>
  ADMIN_ROLES.find((x) => x.id === r)?.label ?? 'Custom role'

const BASE = 1290
const JERSEY_SIZES: Size[] = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL']

let n = 0
function j(
  id: string,
  name: string,
  team: string,
  category: Category,
  league: string,
  type: string,
  primary: string,
  secondary: string,
  pattern: Pattern,
  extra: Partial<Product> = {},
): Product {
  n++
  return {
    id,
    slug: id,
    name,
    team,
    category,
    league,
    type,
    basePrice: BASE,
    isJersey: true,
    kit: { primary, secondary, pattern, numberColor: extra.kit?.numberColor ?? '#ffffff' },
    sizes: JERSEY_SIZES,
    rating: extra.rating ?? 4.6 + ((n * 7) % 4) / 10,
    reviews: extra.reviews ?? 40 + ((n * 37) % 260),
    stock: extra.stock ?? 30 + ((n * 53) % 170),
    season: extra.season ?? '25/26',
    desc: extra.desc ?? '',
    ...extra,
  }
}

const D = (team: string, flavor: string) =>
  `The official-style ${team} ${flavor} in premium breathable micro-polyester with moisture-wicking mesh panels, official team colourway, heat-pressed crest and ZERO TWO SHOP quality promise. Fans-fit cut for everyday supporter wear.`

export const PRODUCTS: Product[] = [
  // ---------------- CLUB ----------------
  j('barca-home-25', 'FC Barcelona 25/26 Home Kit', 'FC Barcelona', 'club', 'La Liga', 'Home Kit', '#004d98', '#a50044', 'stripes', { badge: 'BESTSELLER', featured: true, trending: true, rating: 4.9, reviews: 412, stock: 156, desc: D('Barcelona', 'iconic blaugrana vertical stripes') }),
  j('barca-away-25', 'FC Barcelona 25/26 Away Kit', 'FC Barcelona', 'club', 'La Liga', 'Away Kit', '#e8b93c', '#101014', 'gradient', { badge: 'NEW', rating: 4.7, stock: 88, desc: D('Barcelona', 'golden away strip with dark fade') }),
  j('rma-home-25', 'Real Madrid 25/26 Home Kit', 'Real Madrid', 'club', 'La Liga', 'Home Kit', '#f6f6f4', '#1c2541', 'plain', { badge: 'BESTSELLER', featured: true, trending: true, kit: { primary: '#f6f6f4', secondary: '#1c2541', pattern: 'plain', numberColor: '#1c2541' }, rating: 4.9, reviews: 395, stock: 170, desc: D('Real Madrid', 'pure blanco home shirt with royal navy trim') }),
  j('rma-away-25', 'Real Madrid 25/26 Away Kit', 'Real Madrid', 'club', 'La Liga', 'Away Kit', '#26262c', '#e5152c', 'gradient', { badge: 'NEW', rating: 4.6, stock: 74, desc: D('Real Madrid', 'graphite black away shirt with volcanic red accents') }),
  j('mun-home-25', 'Manchester United 25/26 Home Kit', 'Manchester United', 'club', 'Premier League', 'Home Kit', '#da0a20', '#101014', 'plain', { badge: 'HOT', featured: true, trending: true, rating: 4.8, reviews: 366, stock: 148, desc: D('Manchester United', 'legendary red shirt with black collar detail') }),
  j('mun-away-25', 'Manchester United 25/26 Away Kit', 'Manchester United', 'club', 'Premier League', 'Away Kit', '#f2f0eb', '#da0a20', 'sash', { badge: 'NEW', kit: { primary: '#f2f0eb', secondary: '#da0a20', pattern: 'sash', numberColor: '#101014' }, rating: 4.7, stock: 92, desc: D('Manchester United', 'stone-white away shirt with classic diagonal red sash') }),
  j('liv-home-25', 'Liverpool 25/26 Home Kit', 'Liverpool FC', 'club', 'Premier League', 'Home Kit', '#c8102e', '#101014', 'plain', { badge: 'BESTSELLER', featured: true, rating: 4.9, reviews: 388, stock: 161, desc: D('Liverpool', 'the famous red, engineered for the Kop end') }),
  j('liv-third-25', 'Liverpool 25/26 Third Kit', 'Liverpool FC', 'club', 'Premier League', 'Third Kit', '#101014', '#3ad0c0', 'shoulder', { badge: 'LIMITED', rating: 4.6, stock: 48, desc: D('Liverpool', 'blackout third shirt with aqua underlighting') }),
  j('ars-home-25', 'Arsenal 25/26 Home Kit', 'Arsenal FC', 'club', 'Premier League', 'Home Kit', '#ef0107', '#ffffff', 'plain', { rating: 4.7, kit: { primary: '#ef0107', secondary: '#ffffff', pattern: 'plain', numberColor: '#ffffff' }, stock: 118, desc: D('Arsenal', 'red body with pure white sleeves — a Gunners icon') }),
  j('ars-third-25', 'Arsenal 25/26 Third Kit', 'Arsenal FC', 'club', 'Premier League', 'Third Kit', '#191922', '#e5152c', 'shoulder', { badge: 'NEW', rating: 4.6, stock: 55, desc: D('Arsenal', 'midnight third kit with electric red piping') }),
  j('che-home-25', 'Chelsea 25/26 Home Kit', 'Chelsea FC', 'club', 'Premier League', 'Home Kit', '#034694', '#ffffff', 'plain', { rating: 4.7, stock: 104, desc: D('Chelsea', 'royal blue home shirt straight from Stamford Bridge') }),
  j('che-away-25', 'Chelsea 25/26 Away Kit', 'Chelsea FC', 'club', 'Premier League', 'Away Kit', '#f4f2ee', '#034694', 'hoops', { kit: { primary: '#f4f2ee', secondary: '#034694', pattern: 'hoops', numberColor: '#034694' }, rating: 4.5, stock: 66, desc: D('Chelsea', 'retro-inspired hoops away shirt') }),
  j('psg-home-25', 'Paris Saint-Germain 25/26 Home Kit', 'Paris Saint-Germain', 'club', 'Ligue 1', 'Home Kit', '#001c46', '#e30613', 'center', { badge: 'HOT', trending: true, kit: { primary: '#001c46', secondary: '#e30613', pattern: 'center', numberColor: '#ffffff' }, rating: 4.8, reviews: 301, stock: 137, desc: D('PSG', 'hechter-style navy with the signature centre red stripe') }),
  j('psg-away-25', 'Paris Saint-Germain 25/26 Away Kit', 'Paris Saint-Germain', 'club', 'Ligue 1', 'Away Kit', '#f3f3f3', '#001c46', 'plain', { rating: 4.5, kit: { primary: '#f3f3f3', secondary: '#001c46', pattern: 'plain', numberColor: '#001c46' }, stock: 71, desc: D('PSG', 'clean pearl-white away shirt with navy accents') }),
  j('bay-home-25', 'FC Bayern München 25/26 Home Kit', 'Bayern Munich', 'club', 'Bundesliga', 'Home Kit', '#dc052d', '#ffffff', 'plain', { badge: 'BESTSELLER', rating: 4.8, stock: 122, desc: D('Bayern', 'bavarian red home kit with white contrast trim') }),
  j('bay-away-25', 'FC Bayern München 25/26 Away Kit', 'Bayern Munich', 'club', 'Bundesliga', 'Away Kit', '#0c0c10', '#dc052d', 'gradient', { badge: 'LIMITED', rating: 4.7, stock: 44, desc: D('Bayern', 'blackout away shirt with red fade print') }),
  j('mci-home-25', 'Manchester City 25/26 Home Kit', 'Manchester City', 'club', 'Premier League', 'Home Kit', '#6cabdd', '#ffffff', 'plain', { kit: { primary: '#6cabdd', secondary: '#ffffff', pattern: 'plain', numberColor: '#ffffff' }, rating: 4.7, stock: 110, desc: D('Manchester City', 'sky blue home shirt of the champions') }),
  j('int-home-25', 'FC Internazionale 25/26 Home Kit', 'Inter Milan', 'club', 'Serie A', 'Home Kit', '#0b1f8f', '#101014', 'stripes', { rating: 4.7, kit: { primary: '#0b1f8f', secondary: '#101014', pattern: 'stripes', numberColor: '#ffffff' }, stock: 96, desc: D('Inter', 'nerazzurri blue and black stripes') }),
  j('mil-home-25', 'AC Milan 25/26 Home Kit', 'AC Milan', 'club', 'Serie A', 'Home Kit', '#b00e22', '#101014', 'stripes', { badge: 'HOT', kit: { primary: '#b00e22', secondary: '#101014', pattern: 'stripes', numberColor: '#ffffff' }, rating: 4.8, stock: 101, desc: D('Milan', 'rossoneri red and black — the San Siro classic') }),
  j('juv-home-25', 'Juventus 25/26 Home Kit', 'Juventus', 'club', 'Serie A', 'Home Kit', '#f2f2f2', '#101014', 'stripes', { rating: 4.6, kit: { primary: '#f2f2f2', secondary: '#101014', pattern: 'stripes', numberColor: '#ffffff' }, stock: 87, desc: D('Juventus', 'the bianconeri stripes, re-engineered') }),
  j('bvb-home-25', 'Borussia Dortmund 25/26 Home Kit', 'Borussia Dortmund', 'club', 'Bundesliga', 'Home Kit', '#fde100', '#101014', 'plain', { badge: 'NEW', kit: { primary: '#fde100', secondary: '#101014', pattern: 'plain', numberColor: '#101014' }, rating: 4.7, stock: 93, desc: D('Dortmund', 'electric yellow with black trim — the Yellow Wall special') }),
  j('atm-home-25', 'Atlético Madrid 25/26 Home Kit', 'Atlético Madrid', 'club', 'La Liga', 'Home Kit', '#e30613', '#ffffff', 'stripes', { kit: { primary: '#e30613', secondary: '#ffffff', pattern: 'stripes', numberColor: '#101014' }, rating: 4.6, stock: 78, desc: D('Atlético', 'colchonero red and white stripes') }),
  j('tot-home-25', 'Tottenham Hotspur 25/26 Home Kit', 'Tottenham Hotspur', 'club', 'Premier League', 'Home Kit', '#f4f5f7', '#132257', 'plain', { kit: { primary: '#f4f5f7', secondary: '#132257', pattern: 'plain', numberColor: '#132257' }, rating: 4.5, stock: 82, desc: D('Tottenham', 'lilywhite home shirt with navy accents') }),

  // ---------------- NATIONAL ----------------
  j('arg-home-25', 'Argentina 3-Star Home Kit', 'Argentina', 'national', 'CONMEBOL', 'Home Kit', '#75aadb', '#ffffff', 'stripes', { badge: 'BESTSELLER', featured: true, trending: true, kit: { primary: '#75aadb', secondary: '#ffffff', pattern: 'stripes', numberColor: '#101014' }, season: '2025', rating: 4.9, reviews: 452, stock: 198, desc: D('Argentina', 'world-champion albiceleste sky blue and white stripes') }),
  j('arg-away-25', 'Argentina 2025 Away Kit', 'Argentina', 'national', 'CONMEBOL', 'Away Kit', '#26262e', '#e8b93c', 'gradient', { badge: 'NEW', season: '2025', rating: 4.7, stock: 64, desc: D('Argentina', 'charcoal away kit with golden sun fade') }),
  j('bra-home-25', 'Brazil 2025 Home Kit', 'Brazil', 'national', 'CONMEBOL', 'Home Kit', '#ffdf1b', '#009739', 'plain', { badge: 'BESTSELLER', featured: true, kit: { primary: '#ffdf1b', secondary: '#009739', pattern: 'plain', numberColor: '#009739' }, season: '2025', rating: 4.9, reviews: 421, stock: 187, desc: D('Brazil', 'the canarinho yellow with green trim') }),
  j('bra-away-25', 'Brazil 2025 Away Kit', 'Brazil', 'national', 'CONMEBOL', 'Away Kit', '#1450a3', '#ffdf1b', 'plain', { kit: { primary: '#1450a3', secondary: '#ffdf1b', pattern: 'plain', numberColor: '#ffdf1b' }, season: '2025', rating: 4.6, stock: 77, desc: D('Brazil', 'deep blue away shirt with yellow accents') }),
  j('por-home-25', 'Portugal 2025 Home Kit', 'Portugal', 'national', 'UEFA', 'Home Kit', '#a11c30', '#046a38', 'plain', { badge: 'HOT', season: '2025', rating: 4.8, reviews: 284, stock: 121, desc: D('Portugal', 'sacred deep red with green trim') }),
  j('por-away-25', 'Portugal 2025 Away Kit', 'Portugal', 'national', 'UEFA', 'Away Kit', '#f0eee9', '#a11c30', 'shoulder', { kit: { primary: '#f0eee9', secondary: '#a11c30', pattern: 'shoulder', numberColor: '#a11c30' }, season: '2025', rating: 4.5, stock: 59, desc: D('Portugal', 'pearl away shirt with red shoulder blocks') }),
  j('fra-home-25', 'France 2025 Home Kit', 'France', 'national', 'UEFA', 'Home Kit', '#1c2f6e', '#ffffff', 'plain', { badge: 'BESTSELLER', season: '2025', rating: 4.8, stock: 133, desc: D('France', 'les bleus classic navy with gold detailing') }),
  j('ger-home-25', 'Germany 2025 Home Kit', 'Germany', 'national', 'UEFA', 'Home Kit', '#f5f5f5', '#101014', 'plain', { kit: { primary: '#f5f5f5', secondary: '#101014', pattern: 'plain', numberColor: '#101014' }, season: '2025', rating: 4.6, stock: 94, desc: D('Germany', 'die mannschaft white with black eagle trim') }),
  j('ban-fb-home', 'Bangladesh Football Home Kit', 'Bangladesh', 'national', 'SAFF', 'Home Kit', '#006a4e', '#f42a41', 'plain', { badge: 'HOT', trending: true, kit: { primary: '#006a4e', secondary: '#f42a41', pattern: 'plain', numberColor: '#ffffff' }, season: '2025', rating: 4.9, reviews: 340, stock: 205, desc: D('Bangladesh', 'the red-green of the Tigers — wear your flag') }),
  j('ban-fb-away', 'Bangladesh Football Away Kit', 'Bangladesh', 'national', 'SAFF', 'Away Kit', '#f42a41', '#006a4e', 'plain', { badge: 'NEW', kit: { primary: '#f42a41', secondary: '#006a4e', pattern: 'plain', numberColor: '#ffffff' }, season: '2025', rating: 4.7, stock: 98, desc: D('Bangladesh', 'assertive red away shirt with green trim') }),

  // ---------------- CRICKET ----------------
  j('ban-odi-25', 'Bangladesh Cricket ODI Jersey 2025', 'Bangladesh', 'cricket', 'ICC', 'ODI Kit', '#006a4e', '#f42a41', 'plain', { badge: 'BESTSELLER', featured: true, trending: true, kit: { primary: '#006a4e', secondary: '#f42a41', pattern: 'plain', numberColor: '#ffffff' }, season: '2025', rating: 4.9, reviews: 476, stock: 210, desc: 'The official-style Tigers ODI shirt in deep green with red flash stripes, breathable mesh back panel and embroidered BCB-inspired crest. Built for Mirpur heat and Chittagong humidity alike.' }),
  j('ban-t20-25', 'Bangladesh Cricket T20 Jersey 2025', 'Bangladesh', 'cricket', 'ICC', 'T20 Kit', '#0a4a37', '#f42a41', 'gradient', { badge: 'NEW', season: '2025', rating: 4.8, stock: 134, desc: 'The T20 explosion kit — dark green base with volcanic red energy print across the shoulders, made for the powerplay.' }),
  j('ind-odi-25', 'India Cricket ODI Jersey 2025', 'India', 'cricket', 'ICC', 'ODI Kit', '#1a4a9c', '#ff8f1f', 'gradient', { badge: 'HOT', season: '2025', rating: 4.8, stock: 165, desc: D('India', 'the men in blue with saffron trims') }),
  j('ind-t20-25', 'India Cricket T20 Jersey 2025', 'India', 'cricket', 'ICC', 'T20 Kit', '#0f2d63', '#ff8f1f', 'shoulder', { badge: 'NEW', season: '2025', rating: 4.7, stock: 102, desc: D('India', 'navy T20 kit with saffron shoulder flames') }),
  j('aus-odi-25', 'Australia Cricket ODI Jersey 2025', 'Australia', 'cricket', 'ICC', 'ODI Kit', '#ffcf26', '#00543d', 'plain', { season: '2025', kit: { primary: '#ffcf26', secondary: '#00543d', pattern: 'plain', numberColor: '#00543d' }, rating: 4.6, stock: 88, desc: D('Australia', 'golden away-day kit of the world champions') }),
  j('pak-odi-25', 'Pakistan Cricket ODI Jersey 2025', 'Pakistan', 'cricket', 'ICC', 'ODI Kit', '#0a5c36', '#b8ee6d', 'plain', { season: '2025', rating: 4.6, stock: 91, desc: D('Pakistan', 'starry green with lime accents') }),
  j('eng-odi-25', 'England Cricket ODI Jersey 2025', 'England', 'cricket', 'ICC', 'ODI Kit', '#12244d', '#e5152c', 'shoulder', { season: '2025', rating: 4.5, stock: 74, desc: D('England', 'navy ODI shirt with red trim of the world champs') }),
  j('sa-odi-25', 'South Africa Cricket ODI Jersey 2025', 'South Africa', 'cricket', 'ICC', 'ODI Kit', '#0a5c36', '#ffb612', 'plain', { season: '2025', rating: 4.6, stock: 69, desc: D('South Africa', 'the proteas green with gold trim') }),
  j('nz-odi-25', 'New Zealand Cricket Jersey 2025', 'New Zealand', 'cricket', 'ICC', 'ODI Kit', '#101014', '#9ca3af', 'plain', { badge: 'BESTSELLER', season: '2025', kit: { primary: '#101014', secondary: '#9ca3af', pattern: 'plain', numberColor: '#ffffff' }, rating: 4.7, stock: 96, desc: D('New Zealand', 'the iconic silver fern blackout kit') }),

  // ---------------- RETRO ----------------
  j('retro-barca-92', 'FC Barcelona Retro 1992 Home', 'FC Barcelona', 'retro', 'La Liga', 'Retro Kit', '#004d98', '#a50044', 'stripes', { badge: 'LIMITED', discountPct: 15, kit: { primary: '#004d98', secondary: '#a50044', pattern: 'stripes', numberColor: '#f7d460' }, season: '1992', rating: 4.8, stock: 36, desc: 'Wembley 1992 — the shirt of the first European Cup. Wide collar, classic Meyba-era cut and blaugrana stripes in vintage tones. A collector piece.' }),
  j('retro-mun-99', 'Manchester United Retro 1999 Home', 'Manchester United', 'retro', 'Premier League', 'Retro Kit', '#da0a20', '#101014', 'plain', { badge: 'LIMITED', featured: true, season: '1999', rating: 4.9, stock: 29, desc: 'The Treble season shirt. Sharp collar, roomy retro fit and the red of Camp Nou night. Embroidered details worthy of the comeback kings.' }),
  j('retro-arg-86', 'Argentina Retro 1986 Home', 'Argentina', 'retro', 'CONMEBOL', 'Retro Kit', '#75aadb', '#ffffff', 'stripes', { badge: 'BESTSELLER', discountPct: 20, kit: { primary: '#75aadb', secondary: '#ffffff', pattern: 'stripes', numberColor: '#101014' }, season: '1986', rating: 4.9, stock: 41, desc: 'Mexico 86 — the greatest shirt ever worn. Sun-washed sky blue stripes, retro ribbed collar and golden details.' }),
  j('retro-bra-02', 'Brazil Retro 2002 Home', 'Brazil', 'retro', 'CONMEBOL', 'Retro Kit', '#ffdf1b', '#009739', 'plain', { badge: 'BESTSELLER', kit: { primary: '#ffdf1b', secondary: '#009739', pattern: 'plain', numberColor: '#009739' }, season: '2002', rating: 4.8, stock: 47, desc: 'Yokohama 2002 — penta champions yellow with the iconic wide green collar of that World Cup summer.' }),
  j('retro-rma-02', 'Real Madrid Retro 2002 Home', 'Real Madrid', 'retro', 'La Liga', 'Retro Kit', '#f6f6f4', '#c9a227', 'plain', { badge: 'LIMITED', kit: { primary: '#f6f6f4', secondary: '#c9a227', pattern: 'plain', numberColor: '#101014' }, season: '2002', rating: 4.7, stock: 33, desc: 'Hampden 2002 centenary white and gold — the centenario shirt of the Galácticos era.' }),
  j('retro-aja-95', 'Ajax Amsterdam Retro 1995 Home', 'Ajax Amsterdam', 'retro', 'Eredivisie', 'Retro Kit', '#ffffff', '#d2122e', 'half', { badge: 'LIMITED', kit: { primary: '#ffffff', secondary: '#d2122e', pattern: 'half', numberColor: '#101014' }, season: '1995', rating: 4.7, stock: 38, desc: 'Vienna 1995 — the total footballers\u2019 white and red half-and-half, Umbro-era retro fit with woven crest.' }),

  // ---------------- ACCESSORIES ----------------
  j('acc-ball-pro', 'ZT Pro Match Football', 'ZERO TWO', 'accessories', 'Equipment', 'Match Ball', '#f6f6f4', '#e5152c', 'plain', { basePrice: 2490, isJersey: false, sizes: ['OS'], rating: 4.8, stock: 64, desc: 'FIFA-spec thermal-bonded match ball with textured PU casing, all-weather grip and ZeroTwo Flight print. Size 5.' }),
  j('acc-ball-train', 'ZT Training Football', 'ZERO TWO', 'accessories', 'Equipment', 'Training Ball', '#f6f6f4', '#101014', 'plain', { basePrice: 990, isJersey: false, sizes: ['OS'], rating: 4.6, stock: 132, desc: 'Machine-stitched training ball with high-air retention bladder. Built for club practice and street sessions. Size 5.' }),
  j('acc-boots', 'ZT Glide FG Football Boots', 'ZERO TWO', 'accessories', 'Footwear', 'Firm Ground Boots', '#101014', '#e5152c', 'plain', { basePrice: 4890, isJersey: false, sizes: ['S', 'M', 'L', 'XL'], rating: 4.7, stock: 41, desc: 'Featherweight synthetic upper with speed-molded FG studs, sock-fit collar and red flash design. Sizes map to EU 39–45.' }),
  j('acc-gloves', 'ZT Grip Goalkeeper Gloves', 'ZERO TWO', 'accessories', 'Equipment', 'Keeper Gloves', '#1b1b21', '#e5152c', 'plain', { basePrice: 1690, isJersey: false, sizes: ['S', 'M', 'L', 'XL'], rating: 4.6, stock: 52, desc: '4mm German latex palm, negative cut and punch-zone padding for confident handling in wet Dhaka evenings.' }),
  j('acc-scarf', 'ZT Fan Scarf — Red Army', 'ZERO TWO', 'accessories', 'Fan Gear', 'Scarf', '#e5152c', '#101014', 'plain', { basePrice: 590, isJersey: false, discountPct: 10, sizes: ['OS'], rating: 4.8, stock: 180, desc: 'Double-layer knitted jacquard scarf. ZERO TWO red and black with "GLORY TO THE GAME" weave.' }),
  j('acc-cap', 'ZT Snapback Cap', 'ZERO TWO', 'accessories', 'Fan Gear', 'Cap', '#101014', '#e5152c', 'plain', { basePrice: 690, isJersey: false, sizes: ['OS'], rating: 4.5, stock: 148, desc: 'Structured snapback with flat brim, 3D embroidered ZT mark and adjustable strap.' }),
  j('acc-bag', 'ZT Pro Training Gym Bag', 'ZERO TWO', 'accessories', 'Equipment', 'Gym Bag', '#131317', '#e5152c', 'plain', { basePrice: 1490, isJersey: false, sizes: ['OS'], rating: 4.7, stock: 77, desc: '35L water-resistant training bag with ventilated boot tunnel and padded shoulder strap.' }),
  j('acc-bottle', 'ZT Steel Bottle 750ml', 'ZERO TWO', 'accessories', 'Fan Gear', 'Bottle', '#f6f6f4', '#e5152c', 'plain', { basePrice: 490, isJersey: false, sizes: ['OS'], rating: 4.4, stock: 210, desc: 'Double-wall stainless bottle that keeps water cold for 12 hours. Screw lid with carry loop.' }),
  j('acc-jacket', 'ZT Track Jacket 25/26', 'ZERO TWO', 'accessories', 'Apparel', 'Track Jacket', '#131317', '#e5152c', 'shoulder', { basePrice: 2190, isJersey: false, rating: 4.7, stock: 85, desc: 'Full-zip training track jacket in brushed tricot with red shoulder print and thumbhole cuffs.' }),
  j('acc-pants', 'ZT Track Pants 25/26', 'ZERO TWO', 'accessories', 'Apparel', 'Track Pants', '#131317', '#e5152c', 'plain', { basePrice: 1790, isJersey: false, rating: 4.6, stock: 92, desc: 'Tapered-fit track pants with zipped ankles, side pockets and reflective piping.' }),
  j('acc-armband', 'ZT Captain Armband', 'ZERO TWO', 'accessories', 'Equipment', 'Armband', '#e5152c', '#f6f6f4', 'plain', { basePrice: 190, isJersey: false, sizes: ['OS'], rating: 4.3, stock: 260, desc: 'Elastic captain armband with velcro fit and bold CAPTAIN print.' }),
  j('acc-cones', 'ZT Training Cone Set (10)', 'ZERO TWO', 'accessories', 'Equipment', 'Training Set', '#e5152c', '#101014', 'plain', { basePrice: 690, isJersey: false, sizes: ['OS'], rating: 4.5, stock: 118, desc: 'Set of 10 collapsible marker cones in ZeroTwo red with carry strap.' }),
]

// Populate descriptions for products using template D
for (const p of PRODUCTS) if (!p.desc) p.desc = D(p.team, `${p.type.toLowerCase()}`)

export const CATEGORIES: { id: Category; name: string; tagline: string }[] = [
  { id: 'club', name: 'Club Football', tagline: 'Barcelona to Bayern — every giants\u2019 kit' },
  { id: 'national', name: 'National Teams', tagline: 'Argentina, Brazil, Portugal, Bangladesh & more' },
  { id: 'cricket', name: 'Cricket World Cup', tagline: 'Tigers ODI & T20, plus world rivals' },
  { id: 'retro', name: 'Retro Classics', tagline: '\u201986, \u201999, 2002 — shirts that made history' },
  { id: 'accessories', name: 'Sportswear & Accessories', tagline: 'Balls, boots, fan gear and apparel' },
]

export const LEAGUES = ['La Liga', 'Premier League', 'Ligue 1', 'Bundesliga', 'Serie A', 'Eredivisie', 'CONMEBOL', 'UEFA', 'SAFF', 'ICC', 'Equipment', 'Footwear', 'Fan Gear', 'Apparel']

export const SEED_REVIEWS: Review[] = [
  { id: 'r1', productId: 'ban-odi-25', name: 'Tanvir Ahmed', rating: 5, title: 'Best Tigers jersey in the market', body: 'Fabric quality is genuinely premium. Green is deep and the red print is sharp. Got "RAKIB 07" printed and it looks exactly like broadcast shirts.', date: '2025-11-02', verified: true },
  { id: 'r2', productId: 'ban-odi-25', name: 'Nusrat Jahan', rating: 5, title: 'Perfect gift for my brother', body: 'Ordered XL and the fit chart was accurate. Delivery to Chattogram took 2 days. The mesh panels really help in our weather.', date: '2025-11-18', verified: true },
  { id: 'r3', productId: 'ban-odi-25', name: 'Sakib Hasan', rating: 4, title: 'Very good, slightly loose', body: 'Great quality for the price. I prefer a slimmer fit so would size down next time. Printing on back is excellent quality.', date: '2025-12-01', verified: true },
  { id: 'r4', productId: 'arg-home-25', name: 'Mehedi Hasan', rating: 5, title: ' Albiceleste perfection', body: 'The stripes are properly aligned, collar feels premium. THREE STAR detail is embroidered, not printed. Worth every taka.', date: '2025-10-26', verified: true },
  { id: 'r5', productId: 'arg-home-25', name: 'Arif Islam', rating: 5, title: 'Looks like the real thing', body: 'Wore it to a watch party and everyone asked where I got it. Customization with my name was done perfectly.', date: '2025-11-09', verified: true },
  { id: 'r6', productId: 'barca-home-25', name: 'Farhan Kabir', rating: 5, title: 'Blaugrana done right', body: 'Stripes are wide and true to the 25/26 look. Fabric is thicker than expected — in a good way. ZERO TWO never disappoints.', date: '2025-11-21', verified: true },
  { id: 'r7', productId: 'barca-home-25', name: 'Zarin Tasnim', rating: 4, title: 'Great shirt, slow courier', body: 'Product is 10/10 but the courier took 3 days. The jersey itself fits beautifully and the crest is heat-pressed cleanly.', date: '2025-12-03', verified: false },
  { id: 'r8', productId: 'mun-home-25', name: 'Rafi Chowdhury', rating: 5, title: 'Old Trafford quality', body: 'The red is exactly the shade from TV. Packaging was premium — came in a branded poly with thank-you card.', date: '2025-10-14', verified: true },
  { id: 'r9', productId: 'rma-home-25', name: 'Imran Hossain', rating: 5, title: 'Clean blanco', body: 'White fabric is thick and not see-through at all. Navy trim is elegant. Ordered player version and the fit is athletic.', date: '2025-11-27', verified: true },
  { id: 'r10', productId: 'bra-home-25', name: 'Tahmid Rahman', rating: 5, title: 'Canarinho yellow is vibrant', body: 'Yellow pops beautifully. Green trim embroidery is neat. After 5 washes no colour fade. Recommended.', date: '2025-11-11', verified: true },
  { id: 'r11', productId: 'ban-fb-home', name: 'Ayesha Siddiqua', rating: 5, title: 'Proud to wear it', body: 'Bought for my whole family for the SAFF finals. The red-green looks stunning. Sizes for everyone from S to XXL.', date: '2025-12-06', verified: true },
  { id: 'r12', productId: 'retro-arg-86', name: 'Shakil Mahmud', rating: 5, title: 'A piece of history', body: 'The 86 shirt is my grail. Vintage-washed stripes look incredible. Wembley quality at a Dhaka price.', date: '2025-10-30', verified: true },
  { id: 'r13', productId: 'nz-odi-25', name: 'Ashiqur Rahman', rating: 4, title: 'Blackcaps look', body: 'Blackout kit looks so clean in person. Silver fern print is subtle and premium. Good fit.', date: '2025-11-15', verified: true },
  { id: 'r14', productId: 'psg-home-25', name: 'Nayeem Rahman', rating: 5, title: 'Hechter stripe is back', body: 'Centre stripe done perfectly. Fabric drapes really well. Custom number 7 in white looks class.', date: '2025-12-08', verified: true },
  { id: 'r15', productId: 'acc-ball-pro', name: 'Jubayer Alam', rating: 5, title: 'Match ball feel', body: 'Weight and bounce are spot on. Holding up well after two months of weekly matches on rough grounds.', date: '2025-11-04', verified: true },
]

export const SEED_COUPONS: Coupon[] = [
  { id: 'c1', code: 'ZT10', kind: 'percent', value: 10, minOrder: 1500, active: true, uses: 128 },
  { id: 'c2', code: 'WELCOME15', kind: 'percent', value: 15, minOrder: 2500, active: true, uses: 57 },
  { id: 'c3', code: 'FREESHIP', kind: 'shipping', value: 0, minOrder: 1000, active: true, uses: 214 },
  { id: 'c4', code: 'TIGERS200', kind: 'fixed', value: 200, minOrder: 2000, active: true, uses: 89 },
  { id: 'c5', code: 'RETRO25', kind: 'percent', value: 25, minOrder: 4000, active: false, uses: 12 },
]

export const SEED_SETTINGS: Settings = {
  surchargeXXL: 500,
  surchargeXXXL: 500,
  playerUpcharge: 900,
  customNameFee: 150,
  customNumberFee: 150,
  shipDhaka: 80,
  shipOutside: 130,
  freeShipOver: 4000,
  codEnabled: true,
  bkashEnabled: true,
  nagadEnabled: true,
  cardEnabled: true,
  storeName: 'ZERO TWO SHOP',
  supportPhone: '+880 1700-000000',
  supportEmail: 'support@zerotwoshop.com',
  lowStockThreshold: 20,
  paymentNotes: {
    cod: 'Pay the courier in cash when your kit arrives. Please keep exact change ready.',
    bkash: 'Send the total amount to the merchant number, then press “Place demo order”. You will receive a demo confirmation SMS.',
    nagad: 'Pay via the Nagad app using the merchant number. Demo only — no money moves.',
    card: 'Demo gateway form — use any test card number, e.g. 4111 1111 1111 1111.',
  },
  bkashMerchant: '01700-000000',
}

/* §25 — seeded cart & purchase limit configuration (demo defaults). */
export const SEED_LIMITS: PurchaseLimitsConfig = {
  enabled: true,
  appliesTo: 'both',
  maxDistinctProducts: 10,
  maxTotalUnits: 20,
  maxCartValue: null,
  minCartQty: 1,
  guestCheckoutEnabled: true,
  guestMaxCartValue: 15000,
  groupLimits: {
    retail: { maxTotalUnits: null, maxCartValue: null },
    wholesale: { maxTotalUnits: 50, maxCartValue: 200000 },
    vip: { maxTotalUnits: 40, maxCartValue: 150000 },
  },
}

/* §25.2 — the plan's example table (Home 1–5, Away 1–3, Retro 1–2, bulk-buy kit 2–10). */
export const SEED_PRODUCT_LIMITS: Record<string, ProductLimit> = {
  'barca-home-25': { min: 1, maxPerOrder: 5, maxPerCustomer: null, allowMultiple: true, enabled: true },
  'barca-away-25': { min: 1, maxPerOrder: 3, maxPerCustomer: null, allowMultiple: true, enabled: true },
  'retro-barca-92': { min: 1, maxPerOrder: 2, maxPerCustomer: null, allowMultiple: true, enabled: true },
  'acc-ball-train': { min: 2, maxPerOrder: 10, maxPerCustomer: null, allowMultiple: true, enabled: true },
}

export const SEED_BANNERS: Banner[] = [
  { id: 'b1', slot: 'announcement', title: 'FREE CUSTOM NAME & NUMBER PRINTING ON ALL ORDERS OVER ৳2,500', active: true },
  { id: 'b2', slot: 'announcement', title: 'NEW SEASON 25/26 CLUB KITS — IN STOCK NOW', active: true },
  { id: 'b3', slot: 'announcement', title: 'CASH ON DELIVERY AVAILABLE NATIONWIDE', active: true },
  { id: 'b4', slot: 'hero', title: 'WEAR THE GAME', subtitle: 'Premium club, national and cricket jerseys — printed your way, delivered across Bangladesh.', active: true },
  { id: 'b5', slot: 'promo', title: 'World Cup Cricket Collection', subtitle: 'Tigers kit + every rival nation. Up to 15% off with code TIGERS200.', image: '/img/cricket.jpg', link: '/shop/cricket', active: true },
]

/* ---------------- Phase 3 — dynamic navigation, mottos, homepage sections, shipping zones ---------------- */

export const SEED_NAV_LINKS: NavLinkT[] = [
  { id: 'nav-club', label: 'Clubs', to: '/shop/club', active: true },
  { id: 'nav-national', label: 'National', to: '/shop/national', active: true },
  { id: 'nav-cricket', label: 'Cricket', to: '/shop/cricket', active: true },
  { id: 'nav-retro', label: 'Retro', to: '/shop/retro', active: true },
  { id: 'nav-accessories', label: 'Sportswear', to: '/shop/accessories', active: true },
  { id: 'nav-track', label: 'Track Order', to: '/track-order', active: true },
]

export const SEED_MOTTOS: Motto[] = [
  { id: 'm1', text: 'Wear the game — your way.', active: true },
  { id: 'm2', text: 'From Gulshan to Chattogram, every jersey prints free.', active: true },
  { id: 'm3', text: 'Club nights. World cup days. ZeroTwo always.', active: true },
  { id: 'm4', text: 'Premium kits, honest prices, delivered in 48 hours.', active: true },
  { id: 'm5', text: 'Your name. Your number. Your shirt.', active: true },
]

export const SEED_HOME_SECTIONS: HomeSection[] = [
  { id: 'hero', label: 'Hero banner', active: true },
  { id: 'clubs', label: 'Shop by clubs', active: true },
  { id: 'featured', label: 'Featured drop', active: true },
  { id: 'national', label: 'National teams', active: true },
  { id: 'cricket', label: 'Cricket campaign', active: true },
  { id: 'retro', label: 'Retro collection', active: true },
  { id: 'customization', label: 'Customization', active: true },
  { id: 'promo', label: 'Promo banners', active: true },
  { id: 'testimonials', label: 'Testimonials', active: true },
]

export const SEED_SHIP_ZONES: ShipZone[] = [
  { id: 'z1', zone: 'Inside Dhaka', areas: 'All 49 thanas, Narayanganj, Gazipur, Savar', fee: 80, time: '1–2 days', courier: 'Pathao / ZT Fleet', active: true },
  { id: 'z2', zone: 'Dhaka Division', areas: 'Tangail, Munshiganj, Narsingdi, Manikganj', fee: 110, time: '2 days', courier: 'Steadfast', active: true },
  { id: 'z3', zone: 'Chattogram Division', areas: 'Ctg City, Cox\u2019s Bazar, Cumilla, Noakhali', fee: 130, time: '2–3 days', courier: 'Steadfast', active: true },
  { id: 'z4', zone: 'Khulna / Barishal', areas: 'Khulna City, Jashore, Barishal, Patuakhali', fee: 130, time: '3 days', courier: 'Steadfast', active: true },
  { id: 'z5', zone: 'Rajshahi / Rangpur', areas: 'Rajshahi City, Bogura, Rangpur, Dinajpur', fee: 130, time: '3 days', courier: 'Steadfast', active: true },
  { id: 'z6', zone: 'Sylhet Division', areas: 'Sylhet City, Moulvibazar, Habiganj', fee: 130, time: '2–3 days', courier: 'Steadfast', active: true },
]

/* ---------------- Phase 4 — login history, backup seeds ---------------- */

const today = new Date()
const iso = (daysAgo: number) => new Date(today.getTime() - daysAgo * 86400000).toISOString()

export const SEED_LOGIN_HISTORY: LoginEvent[] = [
  { id: 'lh1', email: 'admin@zerotwoshop.com', ts: iso(0), ip: '103.108.144.23', ok: true, method: 'admin' },
  { id: 'lh2', email: 'manager@zerotwoshop.com', ts: iso(0), ip: '103.217.27.11', ok: true, method: 'admin' },
  { id: 'lh3', email: 'rakib@example.com', ts: iso(1), ip: '45.123.190.77', ok: true, method: 'storefront' },
  { id: 'lh4', email: 'admin@zerotwoshop.com', ts: iso(1), ip: '192.168.4.31', ok: false, method: 'admin' },
  { id: 'lh5', email: 'support@zerotwoshop.com', ts: iso(2), ip: '103.31.80.126', ok: true, method: 'admin' },
]

export const SEED_BACKUP_DESTINATIONS: BackupDestination[] = [
  { id: 'bd1', kind: 'sftp', name: 'Primary — Dhaka NAS', host: 'nas.zerotwoshop.internal', port: 22, user: 'ztbackup', path: '/backups/ztsite', active: true, lastTestOk: true, lastTestAt: iso(1) },
  { id: 'bd2', kind: 'ssh', name: 'Offsite — Singapore VPS', host: '203.0.113.10', port: 22, user: 'root', path: '/var/backups/zerotwo', active: true },
  { id: 'bd3', kind: 'ftp', name: 'Legacy FTP archive', host: 'ftp.oldhost.com', port: 21, user: 'zt_archive', path: '/zerotwo-shop', active: false },
]

export const SEED_BACKUP_JOBS: BackupJob[] = [
  { id: 'bj1', name: 'Nightly database dump', scope: 'database', schedule: 'daily', compression: 'gzip', incremental: false, destinationId: 'bd1', active: true, retention: 14, lastRunAt: iso(0), lastResult: 'ok' },
  { id: 'bj2', name: 'Weekly product images', scope: 'media', schedule: 'weekly', compression: 'gzip', incremental: true, destinationId: 'bd2', active: true, retention: 8, lastRunAt: iso(3), lastResult: 'ok' },
  { id: 'bj3', name: 'Full site snapshot', scope: 'full', schedule: 'manual', compression: 'gzip', incremental: false, destinationId: 'bd1', active: false, retention: 4 },
]

export const SEED_BACKUP_RUNS: BackupRun[] = [
  { id: 'br1', jobId: 'bj1', jobName: 'Nightly database dump', startedAt: iso(0), sizeMb: 14.2, type: 'full', result: 'ok', destination: 'Primary — Dhaka NAS' },
  { id: 'br2', jobId: 'bj2', jobName: 'Weekly product images', startedAt: iso(3), sizeMb: 21.8, type: 'incremental', result: 'ok', destination: 'Offsite — Singapore VPS' },
  { id: 'br3', jobId: 'bj1', jobName: 'Nightly database dump', startedAt: iso(1), sizeMb: 13.9, type: 'full', result: 'ok', destination: 'Primary — Dhaka NAS' },
  { id: 'br4', jobId: 'bj3', jobName: 'Full site snapshot', startedAt: iso(5), sizeMb: 0, type: 'full', result: 'failed', destination: 'Primary — Dhaka NAS' },
]

export const SEED_BACKUP_LIMITS: BackupLimits = { maxDestinations: 5, maxJobs: 8 }

export const SEED_USERS: User[] = [
  {
    id: 'u-admin',
    name: 'ZT Administrator',
    email: 'admin@zerotwoshop.com',
    phone: '+880 1700-000000',
    password: 'admin123',
    role: 'admin',
    adminRole: 'super_admin',
    addresses: [],
    createdAt: iso(400),
  },
  {
    id: 'u-admin-2',
    name: 'Farhana Rahman',
    email: 'manager@zerotwoshop.com',
    phone: '+880 1700-000101',
    password: 'admin123',
    role: 'admin',
    adminRole: 'store_manager',
    addresses: [],
    createdAt: iso(310),
  },
  {
    id: 'u-admin-3',
    name: 'Imran Chowdhury',
    email: 'catalog@zerotwoshop.com',
    phone: '+880 1700-000102',
    password: 'admin123',
    role: 'admin',
    adminRole: 'product_manager',
    addresses: [],
    createdAt: iso(260),
  },
  {
    id: 'u-admin-4',
    name: 'Sadia Islam',
    email: 'orders@zerotwoshop.com',
    phone: '+880 1700-000103',
    password: 'admin123',
    role: 'admin',
    adminRole: 'order_manager',
    addresses: [],
    createdAt: iso(190),
  },
  {
    id: 'u-admin-5',
    name: 'Nayeem Sarkar',
    email: 'content@zerotwoshop.com',
    phone: '+880 1700-000104',
    password: 'admin123',
    role: 'admin',
    adminRole: 'content_editor',
    addresses: [],
    createdAt: iso(120),
  },
  {
    id: 'u-admin-6',
    name: 'Tanjina Akter',
    email: 'support@zerotwoshop.com',
    phone: '+880 1700-000105',
    password: 'admin123',
    role: 'admin',
    adminRole: 'support_agent',
    addresses: [],
    createdAt: iso(64),
  },
  {
    id: 'u-admin-7',
    name: 'Audit Viewer',
    email: 'viewer@zerotwoshop.com',
    phone: '+880 1700-000106',
    password: 'admin123',
    role: 'admin',
    adminRole: 'viewer',
    addresses: [],
    createdAt: iso(20),
  },
  {
    id: 'u-1',
    name: 'Rakib Hasan',
    email: 'rakib@example.com',
    phone: '+880 1712-345678',
    password: 'demo123',
    role: 'customer',
    group: 'vip',
    addresses: [
      { id: 'a1', label: 'Home', name: 'Rakib Hasan', phone: '+880 1712-345678', line1: 'House 42, Road 11, Block C', area: 'Banani', city: 'Dhaka', postcode: '1213', isDefault: true },
      { id: 'a2', label: 'Office', name: 'Rakib Hasan', phone: '+880 1712-345678', line1: 'Level 7, Awal Centre, Kemal Ataturk Ave', area: 'Banani', city: 'Dhaka', postcode: '1213' },
    ],
    createdAt: iso(210),
  },
]

const DEMO_ITEMS = [
  { productId: 'ban-odi-25', name: 'Bangladesh Cricket ODI Jersey 2025', team: 'Bangladesh', size: 'L' as const, version: 'fan' as const, qty: 1, unit: 1290, customName: 'RAKIB', customNumber: '07' },
  { productId: 'arg-home-25', name: 'Argentina 3-Star Home Kit', team: 'Argentina', size: 'M' as const, version: 'fan' as const, qty: 1, unit: 1290 },
]

export const SEED_ORDERS: Order[] = [
  {
    id: 'ZT-10241',
    userId: 'u-1',
    email: 'rakib@example.com',
    items: DEMO_ITEMS,
    subtotal: 2730,
    discount: 0,
    shipping: 80,
    total: 2810,
    address: { name: 'Rakib Hasan', phone: '+880 1712-345678', line1: 'House 42, Road 11, Block C', area: 'Banani', city: 'Dhaka', postcode: '1213' },
    payment: 'Cash on Delivery',
    status: 'Delivered',
    timeline: [
      { status: 'Placed', ts: iso(9) },
      { status: 'Confirmed', ts: iso(8) },
      { status: 'Printing', ts: iso(7), note: 'Custom print: RAKIB 07' },
      { status: 'Shipped', ts: iso(6) },
      { status: 'Delivered', ts: iso(5) },
    ],
    createdAt: iso(9),
  },
  {
    id: 'ZT-10298',
    userId: 'u-1',
    email: 'rakib@example.com',
    items: [{ productId: 'mun-home-25', name: 'Manchester United 25/26 Home Kit', team: 'Manchester United', size: 'XXL' as const, version: 'player' as const, qty: 1, unit: 2690 }],
    subtotal: 2690,
    discount: 269,
    shipping: 80,
    total: 2501,
    coupon: 'ZT10',
    address: { name: 'Rakib Hasan', phone: '+880 1712-345678', line1: 'Level 7, Awal Centre, Kemal Ataturk Ave', area: 'Banani', city: 'Dhaka', postcode: '1213' },
    payment: 'bKash',
    status: 'Shipped',
    timeline: [
      { status: 'Placed', ts: iso(2) },
      { status: 'Confirmed', ts: iso(2) },
      { status: 'Printing', ts: iso(1) },
      { status: 'Shipped', ts: iso(0), note: 'Steadfast Courier — Dhaka zone' },
    ],
    createdAt: iso(2),
  },
  {
    id: 'ZT-10312',
    userId: 'u-1',
    email: 'rakib@example.com',
    items: [{ productId: 'barca-home-25', name: 'FC Barcelona 25/26 Home Kit', team: 'FC Barcelona', size: 'L' as const, version: 'fan' as const, qty: 1, unit: 1290 }],
    subtotal: 1290,
    discount: 0,
    shipping: 130,
    total: 1420,
    address: { name: 'Rakib Hasan', phone: '+880 1712-345678', line1: 'House 42, Road 11, Block C', area: 'Banani', city: 'Dhaka', postcode: '1213' },
    payment: 'Cash on Delivery',
    status: 'Printing',
    timeline: [
      { status: 'Placed', ts: iso(1) },
      { status: 'Confirmed', ts: iso(1) },
      { status: 'Printing', ts: iso(0), note: 'Name print queued' },
    ],
    createdAt: iso(1),
  },
]

/* Activity log 2.0 — a fresh browser opens with rich entries so every new
   surface (severity chips, before→after diffs, metadata panel, filters) has
   something real to show on first visit. Timestamps use fractional days so
   the relative column reads "just now / 45m ago / 2h ago…". */
export const SEED_LOGS: LogEntry[] = [
  {
    id: 'l1', ts: iso(0.008), user: 'admin@zerotwoshop.com', role: 'Super Admin', section: 'settings',
    action: 'store.update', detail: 'Store settings saved (low stock threshold tightened)',
    target: 'Store settings', severity: 'info',
    changes: [{ field: 'Low stock threshold', from: 5, to: 8 }],
    meta: { supportEmail: 'support@zerotwoshop.com' },
  },
  {
    id: 'l2', ts: iso(0.04), user: 'orders@zerotwoshop.com', role: 'Order Manager', section: 'orders',
    action: 'order.status', detail: 'ZT-10423 → Printing — payment verified via bKash TRX CID8213',
    target: 'ZT-10423', severity: 'info',
    changes: [{ field: 'Status', from: 'Confirmed', to: 'Printing' }],
    meta: { total: 4740, items: 2, shipping: 'Inside Dhaka · ৳80' },
  },
  {
    id: 'l3', ts: iso(0.09), user: 'catalog@zerotwoshop.com', role: 'Product Manager', section: 'products',
    action: 'product.delete', detail: 'Deleted Real Madrid Away 2026 (discontinued by supplier)',
    target: 'Real Madrid Away 2026', severity: 'critical',
    changes: [{ field: 'Stock', from: 14, to: 0 }, { field: 'Visibility', from: 'Live', to: 'Removed' }],
  },
  {
    id: 'l4', ts: iso(0.2), user: 'manager@zerotwoshop.com', role: 'Store Manager', section: 'users',
    action: 'permissions.update', detail: 'Content Editor lost access to Shipping',
    target: 'Content Editor', severity: 'warning',
    changes: [{ field: SECTION_LABELS.shipping, from: 'Allowed', to: 'Locked' }],
  },
  {
    id: 'l5', ts: iso(0.35), user: 'admin@zerotwoshop.com', role: 'Super Admin', section: 'limits',
    action: 'limits.update', detail: 'Global cart limits saved (max 4 products · max 8 units · applies to both)',
    target: 'Global cart limits', severity: 'warning',
    changes: [{ field: 'Max distinct products', from: 5, to: 4 }, { field: 'Max total units', from: 10, to: 8 }],
    meta: { appliesTo: 'guests + customers' },
  },
  {
    id: 'l6', ts: iso(0.6), user: 'admin@zerotwoshop.com', role: 'Super Admin', section: 'users',
    action: 'admin.suspend', detail: 'Suspended content@zerotwoshop.com — repeated failed permission escalations',
    target: 'content@zerotwoshop.com', severity: 'critical',
    changes: [{ field: 'Account status', from: 'active', to: 'suspended' }],
    meta: { sectionsLost: 12 },
  },
  {
    id: 'l7', ts: iso(1), user: 'orders@zerotwoshop.com', role: 'Order Manager', section: 'orders',
    action: 'order.create', detail: 'Manual order ZT-10431 for nusrat@example.com (3 items, ৳5,820, discount ৳400)',
    target: 'ZT-10431', severity: 'success',
    meta: { customer: 'nusrat@example.com', items: 3, total: 5820, discount: 400, channel: 'phone order' },
  },
  {
    id: 'l8', ts: iso(1.4), user: 'catalog@zerotwoshop.com', role: 'Product Manager', section: 'products',
    action: 'product.create', detail: 'Created Brazil Home 2026 — fan version, 6 sizes',
    target: 'Brazil Home 2026', severity: 'success',
    meta: { basePrice: 1590, sizes: 6, version: 'fan' },
  },
  {
    id: 'l9', ts: iso(1.8), user: 'admin@zerotwoshop.com', role: 'Super Admin', section: 'shipping',
    action: 'shipping.update', detail: 'Flat rates saved — free-shipping threshold raised to ৳5,000',
    target: 'Flat rates', severity: 'info',
    changes: [{ field: 'Dhaka fee', from: 80, to: 80 }, { field: 'Outside Dhaka fee', from: 120, to: 130 }, { field: 'Free over', from: 4000, to: 5000 }],
  },
  {
    id: 'l10', ts: iso(2), user: 'admin@zerotwoshop.com', role: 'Super Admin', section: 'coupons',
    action: 'coupon.create', detail: 'Created coupon TIGERS200 — ৳200 off, min order ৳2,000',
    target: 'TIGERS200', severity: 'success',
    meta: { kind: 'fixed', value: 200, minOrder: 2000 },
  },
  {
    id: 'l11', ts: iso(2.1), user: 'admin@zerotwoshop.com', role: 'Super Admin', section: 'backups',
    action: 'backup.run', detail: 'Nightly catalog sync → ZT SFTP vault (full, 49.6 MB)',
    target: 'Nightly catalog sync', severity: 'success',
    meta: { destination: 'ZT SFTP vault', type: 'full', sizeMb: 49.6, scope: 'database' },
  },
]

export const TESTIMONIALS = [
  { name: 'Sabbir Ahmed', role: 'Club captain, Dhaka Metro League', text: 'Ordered 16 jerseys for our whole squad with custom names. The fabric survived a full monsoon season of Sunday league. ZeroTwo is our club kit partner now.', rating: 5 },
  { name: 'Nabila Karim', role: 'Football content creator', text: 'The 86 Argentina retro is the best-quality retro shirt I have seen in Bangladesh. The vintage wash detail is insane for this price.', rating: 5 },
  { name: 'Tanjeel Chowdhury', role: 'Founder, Ultras Redust', text: 'Their T20 Tigers jersey print quality matches what you see on TV broadcast. Fast delivery, premium packaging, honest pricing.', rating: 5 },
  { name: 'Mahin Sarkar', role: 'Supporter, Red & Black Brigade', text: 'From size selection to doorstep tracking — the whole experience feels international. Wish they opened a flagship store in Chattogram.', rating: 4 },
]

export const FAQS = [
  { q: 'What is included in the jersey price?', a: 'Every jersey starts at a base price of ৳1,290 which includes the shirt, heat-pressed crest and FREE custom name & number printing on orders over ৳2,500. XXL and XXXL sizes carry a ৳500 surcharge due to additional fabric.' },
  { q: 'How long does customization take?', a: 'Name and number printing is done in-house within 24 hours. Orders placed before 4 PM usually enter the courier flow the same day.' },
  { q: 'What sizes do you carry?', a: 'We carry S, M, L, XL at base price and XXL, XXXL with a ৳500 surcharge. See the size chart on each product page — our fits run true to international fan-version cuts.' },
  { q: 'Do you deliver outside Dhaka?', a: 'Yes. We deliver nationwide via Steadfast and Pathao Courier. Inside Dhaka delivery is ৳80 and takes 1–2 days; outside Dhaka is ৳130 and takes 2–4 days. Orders over ৳4,000 ship free.' },
  { q: 'What payment methods can I use?', a: 'This prototype demonstrates bKash, Nagad, card and cash-on-delivery options. No real payment is processed — it is a design demo only.' },
  { q: 'What is the difference between Fan and Player version?', a: 'Player version uses the exact athletic slim cut, heat-bonded badges and mesh zones worn on pitch, at a ৳900 upcharge. Fan version is the standard supporters\u2019 fit.' },
  { q: 'Can I return or exchange a jersey?', a: 'Unprinted jerseys can be exchanged within 7 days with tags intact. Customized jerseys (name/number printed) can only be exchanged for manufacturing defects.' },
  { q: 'Do you offer bulk / club pricing?', a: 'Yes — for 10+ pieces contact us on WhatsApp with your club logo and we will build a custom quote with team discounts.' },
]

export const SHIP_ZONES = [
  { zone: 'Inside Dhaka', areas: 'All 49 thanas, Narayanganj, Gazipur, Savar', fee: 80, time: '1–2 days', courier: 'Pathao / ZT Fleet' },
  { zone: 'Dhaka Division', areas: 'Tangail, Munshiganj, Narsingdi, Manikganj', fee: 110, time: '2 days', courier: 'Steadfast' },
  { zone: 'Chattogram Division', areas: 'Ctg City, Cox\u2019s Bazar, Cumilla, Noakhali', fee: 130, time: '2–3 days', courier: 'Steadfast' },
  { zone: 'Khulna / Barishal', areas: 'Khulna City, Jashore, Barishal, Patuakhali', fee: 130, time: '3 days', courier: 'Steadfast' },
  { zone: 'Rajshahi / Rangpur', areas: 'Rajshahi City, Bogura, Rangpur, Dinajpur', fee: 130, time: '3 days', courier: 'Steadfast' },
  { zone: 'Sylhet Division', areas: 'Sylhet City, Moulvibazar, Habiganj', fee: 130, time: '2–3 days', courier: 'Steadfast' },
]
