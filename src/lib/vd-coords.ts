/**
 * Coordonnées GPS des principales communes du Canton de Vaud.
 * Utilisé pour géolocaliser les prospects par ville.
 */

export const VD_COORDS: Record<string, [number, number]> = {
  // Grand Lausanne
  "lausanne": [46.5197, 6.6323],
  "renens": [46.5372, 6.5889],
  "prilly": [46.5297, 6.5939],
  "ecublens": [46.5244, 6.5625],
  "chavannes-près-renens": [46.5308, 6.5750],
  "chavannes-pres-renens": [46.5308, 6.5750],
  "crissier": [46.5261, 6.5703],
  "bussigny": [46.5297, 6.5536],
  "bussigny-près-lausanne": [46.5297, 6.5536],
  "epalinges": [46.5508, 6.6814],
  "le mont-sur-lausanne": [46.5531, 6.6153],
  "pully": [46.5117, 6.6617],
  "lutry": [46.5042, 6.6844],
  "paudex": [46.5011, 6.6744],
  "belmont-sur-lausanne": [46.5222, 6.7017],
  "romanel-sur-lausanne": [46.5553, 6.6011],
  "cheseaux-sur-lausanne": [46.5706, 6.6269],
  "jouxtens-mézery": [46.5600, 6.6356],
  "jouxtens-mezery": [46.5600, 6.6356],
  "morrens": [46.5972, 6.6528],
  "bioley-orjulaz": [46.5956, 6.6019],
  "assens": [46.6167, 6.5733],
  "sullens": [46.5922, 6.5472],
  "froideville": [46.6208, 6.6900],
  "etagnières": [46.6286, 6.6222],
  "etagnieres": [46.6286, 6.6222],
  "cugy": [46.6339, 6.6197],
  "poliez-pittet": [46.6328, 6.6467],
  "bretigny-sur-morrens": [46.6092, 6.6375],
  "vufflens-la-ville": [46.5994, 6.5131],
  "penthaz": [46.6097, 6.5339],

  // Riviera (Vevey – Montreux)
  "vevey": [46.4631, 6.8428],
  "montreux": [46.4312, 6.9107],
  "la tour-de-peilz": [46.4525, 6.8528],
  "corsier-sur-vevey": [46.4700, 6.8542],
  "blonay": [46.4750, 6.9003],
  "saint-légier-la chiésaz": [46.4600, 6.9017],
  "saint-leger-la-chiesaz": [46.4600, 6.9017],
  "clarens": [46.4431, 6.9006],
  "villeneuve": [46.3947, 6.9297],
  "chexbres": [46.4800, 6.7711],
  "puidoux": [46.4831, 6.7944],
  "cully": [46.4903, 6.7283],
  "rivaz": [46.4961, 6.7731],
  "st-saphorin-sur-morges": [46.5133, 6.5256], // different St-Saphorin
  "saint-saphorin": [46.4978, 6.7622],
  "chardonne": [46.4869, 6.8556],

  // Nyon
  "nyon": [46.3833, 6.2333],
  "gland": [46.4228, 6.2672],
  "rolle": [46.4572, 6.3369],
  "aubonne": [46.4908, 6.3919],
  "allaman": [46.4706, 6.3925],
  "etoy": [46.4722, 6.3808],
  "st-prex": [46.4672, 6.4561],
  "saint-prex": [46.4672, 6.4561],
  "perroy": [46.4786, 6.3628],
  "tannay": [46.3775, 6.2394],
  "coppet": [46.3667, 6.1883],
  "founex": [46.3722, 6.1892],
  "mies": [46.3500, 6.1667],
  "prangins": [46.3914, 6.2408],
  "commugny": [46.3656, 6.2039],
  "céligny": [46.3453, 6.1747],
  "celegny": [46.3453, 6.1747],
  "bogis-bossey": [46.3611, 6.1931],
  "chavannes-de-bogis": [46.3675, 6.2144],
  "duillier": [46.3928, 6.2361],
  "begnins": [46.4158, 6.2500],
  "luins": [46.4333, 6.2833],
  "tartegnin": [46.4417, 6.2750],
  "coinsins": [46.3975, 6.2361],
  "arnex-sur-nyon": [46.3983, 6.2183],
  "eysins": [46.3892, 6.2303],

  // Morges
  "morges": [46.5113, 6.4995],
  "tolochenaz": [46.5081, 6.4461],
  "saint-sulpice": [46.5086, 6.5328],
  "préverenges": [46.5150, 6.5056],
  "preverenges": [46.5150, 6.5056],
  "lonay": [46.5061, 6.4631],
  "echichens": [46.5147, 6.4461],
  "denges": [46.5214, 6.5339],
  "lully": [46.5225, 6.4739],
  "apples": [46.5667, 6.4167],
  "aubade": [46.5558, 6.4497],
  "chigny": [46.5272, 6.4339],
  "vaux-sur-morges": [46.5267, 6.4672],
  "aclens": [46.5539, 6.5181],
  "bremblens": [46.5481, 6.5358],
  "colombier": [46.5342, 6.4258],
  "féchy": [46.4683, 6.3775],
  "fechy": [46.4683, 6.3775],
  "bursinel": [46.4581, 6.3108],

  // Broye-Vully
  "payerne": [46.8206, 6.9394],
  "avenches": [46.8769, 7.0397],
  "moudon": [46.6714, 6.7972],
  "estavayer-le-lac": [46.8533, 6.8453],
  "cudrefin": [46.9619, 7.0028],
  "lucens": [46.6972, 6.8394],
  "dompierre": [46.9181, 6.9939],
  "henniez": [46.7383, 6.9061],
  "faoug": [46.9208, 7.0853],
  "missy": [46.7772, 6.9033],
  "corcelles-le-jorat": [46.6392, 6.7306],

  // Jura-Nord vaudois
  "yverdon-les-bains": [46.7785, 6.6413],
  "orbe": [46.7264, 6.5314],
  "chavornay": [46.7036, 6.5661],
  "grandson": [46.8094, 6.6467],
  "ste-croix": [46.8236, 6.5017],
  "sainte-croix": [46.8236, 6.5017],
  "vallorbe": [46.7122, 6.3803],
  "romainmôtier": [46.6975, 6.4736],
  "romainmotier": [46.6975, 6.4736],
  "penthalaz": [46.6286, 6.5478],
  "l'isle": [46.6167, 6.4167],
  "cossonay": [46.6156, 6.5017],
  "la sarraz": [46.6617, 6.5008],
  "bière": [46.5417, 6.3369],
  "biere": [46.5417, 6.3369],
  "ballaigues": [46.7386, 6.3433],
  "bretonnières": [46.7500, 6.4667],
  "brettonnieres": [46.7500, 6.4667],
  "mathod": [46.7803, 6.6097],
  "ependes": [46.7778, 6.5703],
  "treycovagnes": [46.8097, 6.6278],
  "essert-sous-champvent": [46.8181, 6.6028],
  "champvent": [46.8053, 6.6131],

  // Aigle
  "aigle": [46.3181, 6.9714],
  "bex": [46.2531, 6.9997],
  "ollon": [46.2953, 6.9847],
  "yvorne": [46.3392, 6.9947],
  "rennaz": [46.3803, 6.9558],
  "noville": [46.3700, 6.9478],
  "corbeyrier": [46.3472, 6.9397],
  "lavey-morcles": [46.1903, 7.0194],
  "gryon": [46.2783, 7.0736],
  "les diablerets": [46.3667, 7.1647],
  "vers-l'église": [46.3317, 7.1058],
  "ormont-dessous": [46.3133, 7.0786],
  "ormont-dessus": [46.3167, 7.1333],

  // Pays-d'Enhaut
  "château-d'oex": [46.4778, 7.1422],
  "chateau-d-oex": [46.4778, 7.1422],
  "rougemont": [46.4867, 7.2053],
  "rossinière": [46.4717, 7.0978],
  "rossiniere": [46.4717, 7.0978],
  "l'étivaz": [46.3900, 7.1906],
};

export function getCoords(ville: string | null | undefined): [number, number] | null {
  if (!ville) return null;
  const key = ville.trim().toLowerCase();
  // Exact match
  if (VD_COORDS[key]) return VD_COORDS[key];
  // Partial match (city name starts with the key)
  const entry = Object.entries(VD_COORDS).find(
    ([k]) => k.startsWith(key) || key.startsWith(k)
  );
  return entry ? entry[1] : null;
}
