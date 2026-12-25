// Every version a thing from the shop comes in. In the shop every one of them is bought on its own.
// ['Name', color, second color, third color (only shoes), { what else is different }]. The first one is how it hangs in the shop.
// The names and colors follow what clothes like these really come in. The order matters: saves remember the number, so add new ones at the end.
// For shoes: spl = 1 paint drops in many colors, 2 = drops in one color (ink), 3 = painted over with a big brush (ink), 4 = scribbles, 5 = gator camo, 6 = dirty
const MULTI = { spl: 1 }, drops = (ink) => ({ spl: 2, ink }), brush = (ink) => ({ spl: 3, ink });
const OTTER = [['Green camo', '#8f9b62', '#4c5a36'], ['Pink camo', '#f2a9bf', '#d9688f'], ['Yellow camo', '#d9b45a', '#7d5a30'], ['Blue camo', '#7fa9d6', '#2f5590'], ['Purple camo', '#9a83c4', '#54408a'], ['Red camo', '#c9524a', '#6e1f24'], ['Black camo', '#4a484f', '#17141c'], ['Grey camo', '#b5b3b5', '#6a676d']];
const HALF = ['Half green, half purple', '#8f9b62', '#4c5a36', { half: '#8a72bd' }];

export const VERSIONS = {
  top: {
    suntee: [['Cream', '#f7efe2', '#e8553d'], ['Black', '#1d1a21', '#f2b13c'], ['Washed blue', '#7fa3bf', '#f7efe2'], ['Pink', '#f0a8b8', '#8a3a4a']],
    sunhood: [['Dusk purple', '#5a4a7a', '#f2b13c'], ['Black', '#1d1a21', '#e8553d'], ['Cream', '#f1e8d8', '#e8553d'], ['Forest', '#2f5d46', '#f2d08a'], ['Heather grey', '#b3b0b3', '#c9473d']],
    rattee: [['Black', '#17141c', '#f7efe2'], ['White', '#f7efe2', '#17141c'], ['Heather grey', '#b3b0b3', '#17141c'], ['Red', '#b8332e', '#f7efe2'], ['Black and flame', '#17141c', '#ff8a2a']],
    ratlong: [['White', '#f7efe2', '#c9473d'], ['Black', '#17141c', '#f7efe2'], ['Forest', '#2c4a38', '#f2d08a'], ['Sand', '#cdb893', '#4a2f27']],
    rathood: [['Cheddar', '#f2b13c', '#17141c'], ['Black', '#17141c', '#f2b13c'], ['Heather grey', '#b3b0b3', '#17141c'], ['Red', '#b8332e', '#f7efe2'], ['Navy', '#28324f', '#f2b13c']],
    molnlong: [['Faded black', '#5d5a60', '#0c0b0e'], ['Dirty blue', '#8ba0b3', '#1f2733'], ['Cotton candy pink', '#e8b3c1', '#4d2b36'], ['Olive green', '#83855f', '#23240f'], ['Cognac brown', '#875a40', '#22110b'], ['Optic white', '#f3f1ed', '#17141c', { wash: 0.5 }], ['Oatmeal beige', '#d8cbb4', '#3d3226'], ['Grey melange', '#b4b2b4', '#1f1d22'], ['Pale purple', '#b9aecd', '#33284a'], ['Burnt orange', '#c9744a', '#33160c']],
    pebtee: [['Faded pink', '#e0b9b6', '#5a3a42'], ['Faded black', '#5d5a60', '#0c0b0e'], ['Dirty blue', '#8ba0b3', '#1f2733'], ['Optic white', '#f3f1ed', '#17141c', { wash: 0.5 }], ['Pale purple', '#b9aecd', '#33284a'], ['Eucalyptus', '#9db5a4', '#24362c']],
    pebhen: [['Eucalyptus', '#a9b0a0', '#262a22'], ['Faded black', '#5d5a60', '#0c0b0e'], ['Oatmeal beige', '#d8cbb4', '#3d3226'], ['Dusty pink', '#d3a5a3', '#4d2b30'], ['Cognac brown', '#a06c4a', '#2c1710']],
    pebsweat: [['Sky and pink', '#b9c4cc', '#f0a8b8'], ['Grey melange', '#c3c1c3', '#8a878c'], ['Black', '#232126', '#4a474f'], ['Pale pink', '#eec6cc', '#d18f9b'], ['Dark orange', '#cf6a33', '#8f3f18'], ['Eucalyptus', '#9db5a4', '#5f7d6a'], ['Violet pink', '#c79fc0', '#8d5f8a']],
    pebknit: [['Olive and pink', '#8a9a6a', '#e0b9b6'], ['Black and white', '#232126', '#efe9df'], ['Brown and blue', '#7a5640', '#93b4cc'], ['Red and pink', '#b03a3a', '#f0a8b8'], ['Lilac and lime', '#b7a6d6', '#c6d67a']],
    pebdenim: [['Light blue', '#7f9ab8', '#2a3444'], ['Washed black', '#4d4a50', '#17141c'], ['Indigo', '#3a4a70', '#d8d3c8'], ['Ecru', '#e6dfd0', '#4a4038'], ['Dirty brown', '#8a7560', '#33261c']],
    valhood: [['Black', '#1d1b20', '#f3efe9'], ['White', '#f1eeea', '#17141c'], ['Heather grey', '#a7a4a8', '#17141c'], ['Royal blue', '#2b479a', '#f3efe9'], ['Red', '#b3222a', '#f3efe9'], ['Navy', '#232b45', '#f3efe9'], ['Faded pink', '#e3a9b6', '#17141c']],
    valup: [['Smoked black', '#4b484f', '#f3efe9'], ['Dust white', '#d9d4cc', '#2a282d'], ['Washed navy', '#46506b', '#e6e3df'], ['Washed green', '#5f6e58', '#ece8df'], ['Washed red', '#8f4442', '#f3efe9']],
    valpuff: [['Red', '#c4202c', '#17141c'], ['Black', '#1d1b20', '#17141c'], ['Cobalt', '#2748b8', '#17141c'], ['Silver', '#b9bcc4', '#4a484f', { shine: 0.75 }], ['Neon yellow', '#d8e83a', '#17141c'], ['Pink', '#ea7fa8', '#7a2448']],
    valfc: [['Burgundy', '#a9232f', '#f3efe9'], ['Black and white', '#1d1b20', '#f3efe9'], ['White and blue', '#f1eeea', '#2b479a'], ['Sky', '#8cc0de', '#f3efe9'], ['Pink and black', '#ee9ab4', '#17141c']],
    dealtee: [['White and orange', '#f7f3ea', '#ff7a1f'], ['White and red', '#f7f3ea', '#d3242b'], ['Black and red', '#17141c', '#d3242b'], ['Heather grey', '#b3b0b3', '#d3242b'], ['Navy', '#232b45', '#ff9ac0'], ['Red', '#c4262c', '#f7f3ea'], ['Pale lime', '#cfe08a', '#2f6fd0']],
    dealhood: [['Forest', '#2f5d46', '#ffcf33'], ['Black', '#17141c', '#d3242b'], ['White', '#f3efe9', '#d3242b'], ['Charcoal', '#4a474d', '#d3242b'], ['Pink', '#f0a3bd', '#e8553d'], ['Washed navy', '#3d4a68', '#f0a8b8'], ['Dark brown', '#4a3026', '#8cc0de'], ['Light mustard', '#d9b45a', '#2f5d46'], ['Plum', '#6a2f52', '#f2b13c'], ['Red', '#c4262c', '#7a4ab0'], ['Pale lime', '#cfe08a', '#2f6fd0'], ['Olive camo', '#85805a', '#ff7a1f', { pat: 15 }]],
    dealnana: [['White', '#f7f3ea', '#17141c'], ['Black', '#17141c', '#f7f3ea'], ['Heather grey', '#b3b0b3', '#17141c'], ['Pale pink', '#f2c3cd', '#8a2a3a'], ['Light blue', '#a9c8de', '#1f2f4a']],
    dealgame: [['Navy and yellow', '#28407a', '#ffcf33'], ['Black and red', '#1d1b20', '#d3242b'], ['Red and white', '#c4262c', '#f7f3ea'], ['Green and white', '#2c6a48', '#f7f3ea'], ['White and purple', '#f3efe9', '#5f3a96']],
    dealshell: [['Yellow', '#ffcf33', '#17141c'], ['Red', '#d3242b', '#17141c'], ['Royal blue', '#2b57b8', '#17141c'], ['White', '#f1eeea', '#17141c'], ['Olive camo', '#85805a', '#17141c', { pat: 15 }], ['Purple', '#6a3f9c', '#17141c']],
    deallong: [['Black and orange', '#17141c', '#ff7a1f'], ['White and red', '#f7f3ea', '#d3242b'], ['Heather grey', '#b3b0b3', '#17141c'], ['Purple', '#5f3a96', '#ffcf33'], ['Moss', '#5a6440', '#f7f3ea']],
    otterhood: [...OTTER, HALF],
    ottercol: [['Navy', '#28407a', '#f7f3ea'], ['White and navy', '#f7f3ea', '#28407a'], ['Black', '#17141c', '#f7f3ea'], ['White and green', '#f7f3ea', '#3a7a4a'], ['Pink', '#f2a9bf', '#7a2448']],
    ottertee: [['White', '#f7f3ea', '#4c5a36'], ['Black', '#17141c', '#8f9b62'], ['White and pink', '#f7f3ea', '#d9688f'], ['White and blue', '#f7f3ea', '#2f5590'], ['Black and red', '#17141c', '#c9524a']],
    niepaint: [['Blue denim', '#3d5573', '#f3efe9'], ['Black denim', '#26242a', '#f3efe9'], ['Grey denim', '#77747a', '#f3efe9'], ['Red denim', '#8f2f2f', '#f3efe9']],
    nieknit: [['Grey', '#8d8a86', '#5f5c5a'], ['Navy', '#28304a', '#1a2036'], ['Ecru', '#e9e0cd', '#cfc3a8'], ['Black', '#232126', '#17141c'], ['Burgundy', '#5c1f2c', '#3d121c'], ['Mustard', '#c9973a', '#8f6620']],
    nietee: [['White', '#f3efe9', '#b9b2a8'], ['Black', '#232126', '#4a474d'], ['Grey', '#a7a4a3', '#737070'], ['Dusty pink', '#dcb3ae', '#a87a78']],
    nieduvet: [['White', '#f3efe9', '#e2dcd2'], ['Black', '#232126', '#17141c'], ['Ecru', '#dccfb4', '#c2b291'], ['Red', '#a8262a', '#7a181c'], ['Silver', '#b9bcc4', '#8f939c', { shine: 0.7 }]],
    ringer: [['Lilac', '#c9c4d2', '#28324f'], ['White and red', '#f7efe2', '#c9473d'], ['Black and white', '#1d1b20', '#f7efe2'], ['Yellow and green', '#efd27a', '#2f5d46']],
    nitelong: [['Black and green', '#17141c', '#9fe07a'], ['Grey', '#8a8790', '#17141c'], ['Navy and yellow', '#28324f', '#ffcf33'], ['White', '#f3efe9', '#28324f']],
    niteshell: [['Charcoal and neon', '#3a3740', '#c9f04a'], ['Black', '#1d1b20', '#4a474f'], ['Stone', '#a9a28f', '#17141c'], ['Orange', '#e8682a', '#17141c'], ['Teal', '#2a6a70', '#f2b13c']],
    nitepuff: [['Navy and orange', '#28324f', '#e8553d'], ['Black', '#1d1b20', '#3a3740'], ['Yellow and black', '#f2c02c', '#17141c'], ['Red and black', '#c4262c', '#17141c'], ['Brown and cream', '#6a4632', '#e6dcc4']],
    track: [['Teal', '#2f7f8c', '#f7efe2'], ['Black', '#1d1b20', '#f7efe2'], ['Red', '#b8262c', '#f7efe2'], ['Navy', '#28324f', '#f2b13c'], ['Forest', '#2c5a40', '#f7efe2'], ['Brown and sky', '#5a3a2c', '#93c4de']],
    resort: [['Pink and teal', '#f0a8b8', '#2f7f8c'], ['Navy and cream', '#28324f', '#f2d08a'], ['Orange and red', '#f0a050', '#a8322c'], ['Mint and green', '#b9dcc4', '#2f5d46'], ['Black and red', '#1d1b20', '#c9473d']],
    knitpolo: [['Cream and olive', '#f7efe2', '#5f7a4a'], ['Navy and cream', '#28324f', '#f1e8d8'], ['Brown and cream', '#6a4632', '#e9dcc0'], ['Sky and white', '#93b8d4', '#f7efe2'], ['Black and white', '#1d1b20', '#f1e8d8']],
    rugby: [['Burgundy and sand', '#46101f', '#d8b98a'], ['Navy and green', '#28324f', '#3a7a4a'], ['Black and white', '#1d1b20', '#f7efe2'], ['Yellow and navy', '#f0bf3c', '#28324f'], ['Pink and red', '#f0a8b8', '#b8332e']],
    cardi: [['Oat and red', '#d8b98a', '#c9473d'], ['Navy and cream', '#28324f', '#efe4cc'], ['Green and yellow', '#4a7050', '#f2c86a'], ['Grey and pink', '#9a979c', '#f0a8b8'], ['Black and white', '#232126', '#efe4cc']],
    argyle: [['Green and yellow', '#5f7a4a', '#f2b13c'], ['Navy and red', '#28324f', '#c9473d'], ['Brown and cream', '#6a4632', '#e6d3b0'], ['Pink and grey', '#e8a0b2', '#8a8790'], ['Black and white', '#232126', '#efe4cc']],
    work: [['Khaki and burgundy', '#7a6f5a', '#46101f'], ['Brown duck', '#9a6a3c', '#3a2418'], ['Black', '#232126', '#f2b13c'], ['Navy', '#2c3650', '#f1e8d8'], ['Olive', '#5c613f', '#e6dcc4']],
    moto: [['Black', '#17141c', '#f7efe2'], ['Brown', '#4a2e20', '#e6d3b0'], ['Oxblood', '#4a1218', '#e6d3b0'], ['White', '#efebe4', '#17141c'], ['Forest', '#1f3a2c', '#e6d3b0']],
    hogtee: [['Black', '#1a171d', '#f7f3ea'], ['White', '#f7f3ea', '#17141c'], ['Faded orange', '#d98a52', '#2a1710'], ['Heather grey', '#b3b0b3', '#17141c'], ['Slime green', '#a9d94a', '#17141c'], ['Royal blue', '#2b479a', '#f7f3ea']],
    blassic: [['Faded black', '#4d4a50', '#efe6d6'], ['Tea stain', '#dccdb0', '#4a2f27'], ['Washed red', '#94423c', '#f1e8d8'], ['Washed navy', '#46506b', '#ece4d4'], ['Dusty pink', '#d3a5a3', '#46202a'], ['Moss', '#6d7050', '#efe6d6']],
    hoghood: [['Mud brown', '#6b5340', '#f1e8d8'], ['Black', '#201d23', '#f1e8d8'], ['Ash grey', '#b9b6b8', '#17141c'], ['Forest', '#33513f', '#f1e8d8'], ['Pig pink', '#e2a3a6', '#46202a']],
    hogjersey: [['Blue and gold', '#2346b4', '#f2b92c'], ['Red and white', '#b8262c', '#f3efe9'], ['Green and black', '#2c6a48', '#1b181d'], ['Black and orange', '#1d1b20', '#e8772c'], ['Purple and gold', '#55308f', '#f2b92c'], ['Sky and navy', '#8cc0de', '#28324f']],
    hommiesweat: [['Washed black', '#48454b', '#e9e2d4'], ['Heather grey', '#bdbabc', '#232126'], ['Bordeaux', '#5f2230', '#ecdcc4'], ['Bottle green', '#2f4a3c', '#ecdcc4'], ['Faded navy', '#3c4663', '#e9e2d4']],
    grunge: [['Red and black', '#a3302c', '#1f1a1e'], ['Pink and grey', '#dfa0ae', '#5d5a60'], ['Green and navy', '#4a6a4e', '#232b45'], ['Yellow and black', '#cfa03c', '#221e22'], ['Blue and black', '#4a6796', '#1f1c24'], ['Brown and cream', '#7a5640', '#e0d0b0']],
    teddy: [['Black and white', '#26242a', '#ece6da'], ['Bordeaux and cream', '#5c1f2c', '#ece0c8'], ['Navy and white', '#28304a', '#ece6da'], ['Bottle green and cream', '#24402f', '#ece0c8'], ['Black and silver', '#1d1b20', '#b9bcc4'], ['Red and black', '#a3262c', '#232126']],
    slimmoto: [['Black', '#17141c', '#f7efe2'], ['Silver', '#b4b7bf', '#4a484f'], ['Cream', '#e9e0cd', '#4a3026'], ['Cherry', '#5a141c', '#e6d3b0'], ['Chocolate', '#3d261b', '#e6d3b0']],
    moptop: [['Cream and brick', '#efe6d6', '#a34a48'], ['Cream and navy', '#efe6d6', '#35405f'], ['Grey and charcoal', '#c4c0bd', '#6b686d'], ['Cream and forest', '#efe6d6', '#4b6a4e'], ['Pink and red', '#ecbcc2', '#b03f42'], ['Mustard and cream', '#d3a345', '#efe6d6']],
    deepv: [['Dirty white', '#ded6c6', '#2a282d'], ['Faded black', '#4d4a50', '#e2dcd0'], ['Ash grey', '#a19ea1', '#232126'], ['Dried blood', '#6a2a2c', '#ecdcc4'], ['Sage', '#929a80', '#23261c']],
    skullzip: [['Smoked black', '#403d43', '#ece4d4'], ['Dirty grey', '#a09c9b', '#1f1c22'], ['Rust', '#8a4a30', '#efe2ca'], ['Washed olive', '#6b6b4c', '#efe6d2'], ['Night blue', '#323c58', '#e6e0d4']],
    grungecardi: [['Olive', '#7d7a52', '#5a5638'], ['Black and red', '#2a272c', '#8f2f2f'], ['Oatmeal', '#cfc0a2', '#a08c68'], ['Lilac', '#a595c2', '#76649a'], ['Moss and rust', '#5f6a48', '#99502f']],
    collage: [['Black', '#1c191f', '#f1ece4'], ['White', '#f3efe9', '#17141c'], ['Faded black', '#4d4a50', '#e6e0d6', { wash: 2 }], ['Butter', '#ecd9a0', '#7a1f24'], ['Baby pink', '#f0bcc8', '#8a1f34']],
    dramahood: [['Hot pink', '#e0608f', '#f7efe2'], ['Black and pink', '#1d1b20', '#ee7fae'], ['Cream and red', '#efe4cc', '#b8262c'], ['Sky and navy', '#a3c4dc', '#28324f'], ['Grey and black', '#aeabae', '#17141c']],
  },
  pants: {
    mudslim: [['Mud wash', '#776d5f', '#c9bfa6'], ['Dirty blue', '#6d8299', '#c9bfa6'], ['Raw indigo', '#2f3a58', '#c9bfa6'], ['Washed grey', '#8d8a90', '#c9bfa6'], ['Faded black', '#3f3c43', '#a39a86'], ['Bone', '#ddd3bd', '#b8ab8e']],
    waxed: [['Black wax', '#1d1a20', '#17141c'], ['Petrol', '#24343c', '#17141c'], ['Oxblood', '#3d141a', '#17141c'], ['Olive wax', '#3d3d28', '#17141c'], ['Silver', '#a4a7b0', '#6a6d75']],
    patched: [['Light blue', '#8fa9c4', '#4a6388'], ['Dark indigo', '#364463', '#8fa5bd'], ['Grey', '#8a878d', '#4d4a50'], ['Mud brown', '#7d6a55', '#5a7390'], ['Washed black', '#3f3c42', '#77747a']],
    wordleg: [['Ice blue and white', '#8fb0cc', '#f7f3ea'], ['Black and white', '#2a282d', '#f7f3ea'], ['Dark blue and red', '#38486b', '#d8433e'], ['White and black', '#ece7dd', '#17141c'], ['Grey and pink', '#8f8c92', '#f2a3bd']],
    blown: [['Storm grey', '#66636a', '#e6e0d2'], ['Blown black', '#312e34', '#e6e0d2'], ['Sun bleached', '#a9bdcd', '#e6e0d2'], ['Dirty blue', '#5f7894', '#e6e0d2']],
    washed: [['Light blue', '#9db4c9', '#e6e0d2'], ['Mid blue', '#6b89ab', '#e6e0d2'], ['Washed black', '#4d4a50', '#e6e0d2'], ['Indigo', '#3a4a70', '#e6e0d2'], ['White', '#efebe2', '#d8d0c0']],
    ripped: [['Mid blue', '#5a6f8c', '#e6e0d2'], ['Black', '#2c2a30', '#e6e0d2'], ['Light blue', '#a3b8ca', '#e6e0d2'], ['Grey', '#807d83', '#e6e0d2']],
    mud: [['Dirty grey', '#8b8f8a', '#c9bfa6'], ['Dirty blue', '#7c92a8', '#c9bfa6'], ['Dirty brown', '#85725c', '#c9bfa6'], ['Faded black', '#4d4a50', '#a39a86'], ['Dirty pink', '#c09c98', '#d8c9bd']],
    valsweat: [['Black', '#1d1b20', '#f3efe9'], ['Heather grey', '#a7a4a8', '#17141c'], ['White', '#efece7', '#17141c'], ['Navy', '#232b45', '#f3efe9'], ['Red', '#a8262a', '#f3efe9']],
    otterpant: OTTER,
    splat: [['Blue denim', '#6f87a3', '#f3efe9'], ['White denim', '#efebe2', '#d8d0c0', { spl: 1 }], ['Black denim', '#26242a', '#4a474d'], ['Raw denim', '#2f3c5c', '#f3efe9', { spl: 1 }]],
    knees: [['Brown duck', '#a87b4a', '#7d5a36'], ['Black', '#26242a', '#17141c'], ['Moss', '#6a6a48', '#4a4a30'], ['Cream', '#e6dcc4', '#cbbd9c'], ['Navy', '#2c3650', '#1f2740'], ['Black and brown', '#26242a', '#9a6a3c']],
    cords: [['Brown', '#6a4a3a', '#46101f'], ['Burgundy', '#5c1f2c', '#46101f'], ['Olive', '#66683f', '#46101f'], ['Cream', '#e3d6ba', '#46101f'], ['Navy', '#2c3650', '#46101f'], ['Mustard', '#bf8a34', '#46101f']],
    camo: [['Woodland', '#7a7f5a', '#4a4632'], ['Desert', '#cdb88f', '#8f7350'], ['Snow', '#dcdad6', '#8a878c'], ['Night blue', '#4a5f86', '#26304e'], ['Pink', '#e8a3b6', '#a8506e'], ['Hunter orange', '#d9763a', '#6a3a20']],
    strap: [['Black and neon', '#2a2830', '#c9f04a'], ['Black', '#1d1b20', '#4a474f'], ['Olive', '#5c613f', '#17141c'], ['Stone', '#b3aa92', '#4a4438'], ['Navy and orange', '#28324f', '#e8682a']],
    snaps: [['Navy', '#28324f', '#f7efe2'], ['Black', '#1d1b20', '#f7efe2'], ['Red', '#b8262c', '#f7efe2'], ['Forest', '#2c5a40', '#f7efe2'], ['Sky', '#7fb0d0', '#28324f']],
    resort: [['Pink and teal', '#f0a8b8', '#2f7f8c'], ['Navy and cream', '#28324f', '#f2d08a'], ['Orange and red', '#f0a050', '#a8322c'], ['Mint and green', '#b9dcc4', '#2f5d46'], ['Black and red', '#1d1b20', '#c9473d']],
    linen: [['Ecru', '#e6dcc4', '#d8b98a'], ['White', '#f3efe6', '#e2dac8'], ['Sand', '#c7ab80', '#a88c60'], ['Sage', '#a3ae92', '#7d8a6a'], ['Black', '#2c2a30', '#17141c']],
    plaid: [['Red and navy', '#c9473d', '#28324f'], ['Blue and white', '#5f84b8', '#f1ece2'], ['Green and red', '#3f6a4a', '#a8322c'], ['Black and grey', '#2c2a30', '#8a8790'], ['Pink and lilac', '#eeb2c2', '#9a83c4']],
    leather: [['Black', '#1f1c24', '#17141c'], ['Brown', '#4a2e20', '#2c1a12'], ['Oxblood', '#4a1218', '#2c0a0e'], ['White', '#e9e4dc', '#c9c2b6'], ['Red', '#a31f26', '#6a1218']],
  },
  shoes: {
    hogs: [['Grey and slime green', '#8b8d92', '#26242a', '#8fe03c'], ['Black and orange', '#26242a', '#f1eeea', '#e8772c'], ['White and royal', '#f1eeea', '#f3efe9', '#2b57b8'], ['Royal and black', '#2450c4', '#f1eeea', '#1d1b20'], ['Pig pink', '#eaa9ae', '#f7efe2', '#8a3a4a'], ['Mud', '#7d6248', '#d8c8a8', '#3a2418', { spl: 6 }]],
    winged: [['White and gold', '#f1eeea', '#f3efe9', '#e0b040'], ['Black and red', '#1f1c22', '#f3efe9', '#c4262c'], ['White and sky', '#f3efe9', '#f3efe9', '#8cc0de'], ['Silver', '#b9bcc4', '#f1eeea', '#7c8089', { shine: 0.8 }], ['Beat up white', '#e2dac9', '#c9b48f', '#c4262c', { spl: 6 }], ['Pink and white', '#ee9ab4', '#f7efe2', '#f7efe2']],
    eighty: [['Red and cream', '#ece2cc', '#e6dcc4', '#a83434', { spl: 6 }], ['Navy and gold', '#d9ab3c', '#ece2cc', '#2c3a60', { spl: 6 }], ['Grey and black', '#a3a0a4', '#ddd6c8', '#2a282d', { spl: 6 }], ['Purple and grey', '#b9b5bb', '#ece2cc', '#5a4080'], ['Green and cream', '#ece2cc', '#e6dcc4', '#33604a'], ['Pink and brown', '#e3a9b0', '#ece2cc', '#5a3a2c']],
    loose: [['Black and bone', '#232126', '#e9dfc8', '#17141c'], ['Bone', '#ddd2ba', '#e9dfc8', '#17141c'], ['Dirty black', '#3a373c', '#ddcfb0', '#17141c', { spl: 6 }], ['Red', '#a32a2c', '#efe6d2', '#17141c'], ['Scribbled white', '#efeae0', '#efe6d2', '#c4262c', { spl: 4 }], ['Mustard', '#c49334', '#efe6d2', '#17141c']],
    harness: [['Black', '#1b181d', '#17141c', '#26232a'], ['Cognac', '#8a5230', '#2c1a12', '#5c3420'], ['Sand suede', '#c7a982', '#4a3426', '#a88860', { shine: 0.05 }], ['Black suede', '#2c292f', '#17141c', '#1d1b20', { shine: 0.05 }], ['Silver', '#b4b7bf', '#17141c', '#8a8d95', { shine: 0.85 }]],
    slides: [['Blue', '#3a5a8c', '#28324f', '#f7efe2'], ['Black', '#1d1b20', '#17141c', '#f7efe2'], ['White', '#f1eeea', '#dcd6cc', '#17141c'], ['Pink', '#f0a8b8', '#d9688f', '#f7efe2'], ['Red', '#c4262c', '#8f1a20', '#f7efe2']],
    fur: [['Black', '#232126', '#17141c', '#f3efe9'], ['White', '#f3efe9', '#e2dcd2', '#17141c'], ['Pink', '#f2a9c4', '#e58bb0', '#f7f3ea'], ['Grey', '#a7a4a8', '#8a878c', '#17141c'], ['Blue', '#3f6fc4', '#2f5590', '#f3efe9'], ['Red', '#c4262c', '#8f1a20', '#f7f3ea'], ['Neon green', '#c4ea4a', '#a5cc30', '#17141c'], ['Cookie brown', '#8a6040', '#5a3a2c', '#f3efe9']],
    foam: [['Sand', '#e6dcc4', '#d8c8a8', '#d8c8a8'], ['Onyx', '#26242a', '#1d1b20', '#1d1b20'], ['Stone sage', '#a3a88c', '#8f9478', '#8f9478'], ['Ochre', '#c98a3a', '#b3772c', '#b3772c'], ['Clay red', '#a8503a', '#93422e', '#93422e'], ['Cream', '#f3eee0', '#e6dfcd', '#e6dfcd']],
    puffs: [['White and red', '#f7efe2', '#d9d2dc', '#e8553d'], ['All black', '#232126', '#17141c', '#3a3740'], ['Black and white', '#232126', '#f1eeea', '#f1eeea'], ['Blue', '#4a78c0', '#f1eeea', '#28324f'], ['Pink', '#f2b3c6', '#f7efe2', '#d9688f']],
    slabs: [['Black and white', '#17141c', '#f7efe2', '#8a8492'], ['White', '#f3efe9', '#f7efe2', '#c4262c'], ['All black', '#1d1b20', '#17141c', '#3a3740'], ['Red', '#b8262c', '#f7efe2', '#17141c'], ['Cream and gum', '#ece2cc', '#b9793f', '#8a6248']],
    gum: [['Green', '#5f7a4a', '#b9793f', '#f7efe2'], ['Black', '#26242a', '#b9793f', '#f7efe2'], ['Navy', '#2c3a60', '#b9793f', '#f7efe2'], ['Burgundy', '#6a2030', '#b9793f', '#f7efe2'], ['Grey', '#a09da1', '#b9793f', '#f7efe2'], ['Sky', '#8cb4d2', '#b9793f', '#f7efe2'], ['Pink', '#eaa3b4', '#b9793f', '#f7efe2']],
    ratmid: [['Red and black', '#c9473d', '#f7efe2', '#17141c'], ['Royal blue', '#2b57b8', '#f7efe2', '#17141c'], ['Black and white', '#f3efe9', '#f7efe2', '#17141c'], ['Pine green', '#2c6a48', '#f7efe2', '#17141c'], ['University blue', '#8cc0de', '#f7efe2', '#f3efe9'], ['Mocha', '#e6d8c0', '#f1e8d8', '#6a4632']],
    sock: [['Black and white', '#1d1b20', '#f3efe9', '#1d1b20'], ['All black', '#1d1b20', '#17141c', '#17141c'], ['All white', '#f1eeea', '#f3efe9', '#e2dcd2'], ['Grey and white', '#8a8790', '#f3efe9', '#8a8790'], ['Black and red', '#1d1b20', '#f3efe9', '#c4262c'], ['Navy', '#28324f', '#f3efe9', '#17141c'], ['Burgundy', '#5c1f2c', '#f3efe9', '#17141c'], ['Pink', '#eaa3b4', '#f3efe9', '#17141c'], ['Beige', '#cdb893', '#f1e8d8', '#cdb893']],
    triple: [['Grey and blue', '#d9d4cc', '#f3efe9', '#8f9aa8'], ['Black, white and red', '#1d1b20', '#f3efe9', '#c4262c'], ['All black', '#232126', '#17141c', '#3a3740'], ['All white', '#f1eeea', '#f3efe9', '#dcd6cc'], ['Neon green', '#c9ea4a', '#f1f0dc', '#8a8f7a'], ['Pink and black', '#ee9ab4', '#f3efe9', '#232126'], ['Orange and black', '#ee7a2c', '#f3efe9', '#232126'], ['Faded blue', '#7f97b8', '#d8d6cf', '#52688a'], ['Smudged beige', '#d3c6ad', '#e0d8c4', '#a89a80', { spl: 6 }]],
    split: [['Black', '#17141c', '#17141c', '#17141c'], ['Painted white', '#26242a', '#e2dcd2', '#17141c', brush('#f1ede6')], ['Painted silver', '#26242a', '#17141c', '#17141c', brush('#b9bcc4')], ['White', '#f3efe9', '#e2dcd2', '#f3efe9'], ['Red', '#a31f26', '#17141c', '#a31f26'], ['Gold', '#c9a24a', '#17141c', '#c9a24a', { shine: 0.85 }], ['Silver', '#b9bcc4', '#17141c', '#b9bcc4', { shine: 0.85 }], ['Cognac', '#8f5630', '#2c1a12', '#8f5630']],
    surplus: [['White, grey and gum', '#f1ede6', '#b9793f', '#a9a49c'], ['Paint splatter white', '#f4f1ea', '#f1ede6', '#dedad2', MULTI], ['Paint splatter black', '#26242a', '#17141c', '#3a3740', MULTI], ['Paint splatter grey', '#b9b7b8', '#e6e2da', '#9a979a', MULTI], ['Oil blue drops', '#f4f1ea', '#f1ede6', '#dedad2', drops('#2f5a86')], ['Orange drops', '#f4f1ea', '#f1ede6', '#dedad2', drops('#ee7a2c')], ['Pewter drops', '#f4f1ea', '#e6e2da', '#c9c5bf', drops('#77767c')], ['Painted white', '#4a3a30', '#e6e2da', '#6a5a4c', brush('#f1ede6')], ['Scribbled on', '#f4f1ea', '#f1ede6', '#dedad2', { spl: 4 }], ['Black and gum', '#232126', '#b9793f', '#3a3740'], ['All black', '#1d1b20', '#17141c', '#26242a'], ['Navy and gum', '#2c3650', '#b9793f', '#4a5470'], ['Silver', '#b9bcc4', '#f1ede6', '#9a9da6', { shine: 0.8 }], ['Dirty white', '#e6dfd0', '#c9a87a', '#b3a994', { spl: 6 }]],
    splash: [['White and green', '#f7f3ea', '#f7f3ea', '#5f9c5a'], ['White and red', '#f7f3ea', '#f7f3ea', '#c4262c'], ['White and black', '#f7f3ea', '#f7f3ea', '#1d1b20'], ['White and grey', '#f7f3ea', '#f7f3ea', '#a7a4a8'], ['Black and white', '#1d1b20', '#f7f3ea', '#f7f3ea'], ['Pink', '#f2a3bd', '#f7f3ea', '#f7f3ea'], ['Blue', '#4a8ad8', '#f7f3ea', '#f7f3ea'], ['Green and black', '#4f9a52', '#f7f3ea', '#1d1b20'], ['Yellow and purple', '#f2cf3c', '#f7f3ea', '#6a3f9c'], ['Green camo', '#8f9b62', '#f7f3ea', '#4c5a36', { spl: 5 }], ['Pink camo', '#f2a9bf', '#f7f3ea', '#d9688f', { spl: 5 }]],
    runner: [['Stone and pink', '#c9c4bc', '#e6e0d2', '#e0b9b6'], ['Black and grey', '#26242a', '#8a8790', '#5d5a60'], ['White and silver', '#f1eeea', '#f1eeea', '#b9bcc4'], ['Green and cream', '#7d8a6a', '#e6e0d2', '#c9bfa6'], ['Orange and brown', '#d97a3c', '#e6d8c0', '#6a4632'], ['Dirty blue', '#8ba0b3', '#e0d8c4', '#5a6f8c', { spl: 6 }]],
    suede: [['Maple', '#a87b5a', '#e6dcc4', '#8a6248'], ['Black', '#26242a', '#b9793f', '#17141c'], ['Sand', '#d3c0a0', '#e6dcc4', '#b8a27c'], ['Sage', '#8f9a7c', '#e6dcc4', '#737d60'], ['Burgundy', '#5c1f2c', '#b9793f', '#46101f'], ['Cola brown', '#4a3026', '#b9793f', '#33201a']],
    boots: [['Black and neon', '#2a2830', '#17141c', '#c9f04a'], ['All black', '#1d1b20', '#17141c', '#26242a'], ['Olive', '#5c613f', '#3a3c28', '#44482e'], ['Yellow', '#f2c02c', '#e6dcc4', '#d9a51c'], ['Navy and red', '#28324f', '#f1eeea', '#c4262c']],
    glow: [['White and green', '#f7efe2', '#9ff04a', '#28324f'], ['Black and blue', '#1d1b20', '#4ad8f0', '#3a3740'], ['Black and pink', '#1d1b20', '#ff5aa8', '#3a3740'], ['White and orange', '#f7efe2', '#ff9a3a', '#c4262c']],
    loafer: [['Oxblood', '#46101f', '#17141c', '#f0c24a'], ['Black', '#1d1b20', '#17141c', '#f0c24a'], ['Cognac', '#8f5630', '#2c1a12', '#f0c24a'], ['White', '#efebe4', '#d8b98a', '#c9c4d2'], ['Forest', '#1f3a2c', '#17141c', '#f0c24a']],
  },
  extra: {
    skinny: [['Black dots', '#1d1a20'], ['Red dots', '#9c2428'], ['Navy dots', '#28324f'], ['Bottle green dots', '#24473a'], ['Brown dots', '#5a3a2c']],
    chains: [['Silver', '#c9c6d0'], ['Gold', '#e6b842'], ['Black', '#3a3740']],
    long: [['Pink', '#f0a8b8'], ['Camel', '#c9a070'], ['Grey melange', '#b4b2b4'], ['Black', '#232126'], ['Lilac', '#b7a6d6'], ['Bright green', '#5fae5a']],
    check: [['Pink', '#d9688f'], ['Blue', '#4a78c0'], ['Green', '#4a8a5a'], ['Burgundy', '#7a2337'], ['Brown', '#8a6040'], ['Lilac', '#9a83c4']],
    moon: [['Black', '#1d1b20'], ['White', '#efebe4'], ['Silver', '#b9bcc4'], ['Pink', '#ee8fb0'], ['Red', '#b3222a'], ['Brown', '#5a3a2c']],
    crisps: [['Salted', '#ffcf33'], ['Vinegar', '#3a78d0'], ['Sour cream', '#4f9a52'], ['Hot', '#d3242b'], ['Barbecue', '#3a2418']],
    pearls: [['Pearl', '#f7efe2'], ['Black pearl', '#3a3740'], ['Pink', '#f0a8b8'], ['Turquoise', '#4ab8b0'], ['Coral', '#ee7a5a']],
    sling: [['Black', '#2a2830'], ['Olive', '#5c613f'], ['Orange', '#e8682a'], ['Red', '#c4262c'], ['Neon', '#c9f04a']],
    wallet: [['Silver', '#c9c4d2'], ['Gold', '#f0c24a'], ['Black', '#3a3740']],
    bear: [['Brown', '#a87b5a'], ['Honey', '#d9a85a'], ['White', '#efe9df'], ['Pink', '#f0a8b8'], ['Black', '#3a3740']],
  },
  hat: {
    durag: [['Navy', '#28324f', '#28324f'], ['Black', '#1d1b20', '#1d1b20'], ['Red', '#b8262c', '#b8262c'], ['White', '#f1eeea', '#f1eeea'], ['Purple', '#6a3f9c', '#6a3f9c']],
    trucker: [['White and red', '#f7efe2', '#c9473d'], ['White and black', '#f7efe2', '#17141c'], ['Black', '#26242a', '#f2b13c'], ['Cream and green', '#efe4cc', '#2f5d46'], ['Pink and brown', '#f0a8b8', '#4a3026']],
    camp: [['Faded pink', '#d9b8b4', '#5a3a42'], ['Faded black', '#5d5a60', '#0c0b0e'], ['Dirty blue', '#8ba0b3', '#1f2733'], ['Oatmeal beige', '#d8cbb4', '#3d3226'], ['Olive green', '#83855f', '#23240f']],
    mohair: [['Sage and pink', '#a9c0a6', '#f0a8b8'], ['Black', '#232126', '#4a474f'], ['Pink and red', '#f0a8b8', '#b8332e'], ['Sky and white', '#a3c4dc', '#f1eeea'], ['Orange and lilac', '#e08a4a', '#b7a6d6']],
    valcap: [['Smoked black', '#2a282d', '#f3efe9'], ['White', '#efece7', '#17141c'], ['Navy', '#2c3650', '#f3efe9'], ['Beige', '#cdbfa4', '#17141c'], ['Red', '#a8262a', '#f3efe9']],
    dealfive: [['Forest', '#2f5d46', '#ffcf33'], ['Black', '#1d1b20', '#d3242b'], ['Navy', '#28324f', '#d3242b'], ['Red', '#c4262c', '#f7f3ea'], ['Khaki', '#b8a47c', '#d3242b'], ['Pink', '#f0a3bd', '#e8553d']],
    dealbean: [['Red', '#c9473d', '#ffcf33'], ['Black', '#1d1b20', '#d3242b'], ['Heather grey', '#a7a4a8', '#d3242b'], ['Navy', '#28324f', '#f0a8b8'], ['Light mustard', '#d9b45a', '#2f5d46'], ['Pink', '#f0a3bd', '#e8553d']],
    otterhat: [['Olive', '#4c5a36', '#f7f3ea'], ['Black', '#1d1b20', '#f7f3ea'], ['Navy', '#28407a', '#f7f3ea'], ['Pink', '#f2a9bf', '#7a2448'], ['White', '#f3efe9', '#4c5a36']],
    hogcap: [['Black and orange', '#1d1b20', '#e8772c'], ['Navy and cream', '#28324f', '#f1e8d8'], ['Mud', '#6b5340', '#f1e8d8'], ['Cream and brown', '#ece0c8', '#4a2f27'], ['Slime green', '#a9d94a', '#17141c']],
    beret: [['Burgundy', '#46101f', '#46101f'], ['Black', '#1d1b20', '#1d1b20'], ['Camel', '#b88a5a', '#b88a5a'], ['Cream', '#efe4cc', '#efe4cc'], ['Navy', '#28324f', '#28324f']],
    bala: [['Charcoal and red', '#3a3740', '#c9473d'], ['Black', '#1d1b20', '#26242a'], ['Cream', '#efe4cc', '#d8c8a8'], ['Navy and yellow', '#28324f', '#f2b13c'], ['Neon', '#c9f04a', '#17141c']],
    bunny: [['Pink and white', '#f0a8b8', '#f7efe2'], ['White and pink', '#f3efe9', '#f0a8b8'], ['Black', '#26242a', '#8a8790'], ['Lilac and cream', '#b7a6d6', '#f1e8d8'], ['Brown and cream', '#8a6040', '#efe4cc']],
    furry: [['Green', '#8fb58a', '#8fb58a'], ['Pink', '#ee9ab4', '#ee9ab4'], ['Black', '#2c2a30', '#2c2a30'], ['Cream', '#efe4cc', '#efe4cc'], ['Blue', '#6a9ad8', '#6a9ad8']],
    trapper: [['Brown and sand', '#6a4a3a', '#d8b98a'], ['Black', '#26242a', '#8a8790'], ['Red and cream', '#a8262a', '#efe4cc'], ['Olive and brown', '#5c613f', '#6a4632']],
    cowboy: [['Brown', '#6a4a3a', '#17141c'], ['Black', '#1d1b20', '#c9c4d2'], ['White', '#efe9df', '#8a6040'], ['Pink', '#ee8fb0', '#f7efe2'], ['Sand', '#cdb08a', '#4a2e20']],
    straw: [['Straw and red', '#ecd08a', '#c9473d'], ['Straw and black', '#ecd08a', '#17141c'], ['Straw and navy', '#e6cf9a', '#28324f'], ['Dark straw', '#b88f56', '#efe4cc']],
    mushroom: [['Red and white', '#c9473d', '#f7efe2'], ['Brown and cream', '#8a6040', '#efe4cc'], ['Blue and white', '#4a78c0', '#f7efe2'], ['Purple and yellow', '#7a52a8', '#f2d86a']],
    propel: [['Blue and yellow', '#3a5a8c', '#f2b13c'], ['Red and white', '#c4262c', '#f7efe2'], ['Green and pink', '#4a8a5a', '#f0a8b8'], ['Black and white', '#1d1b20', '#f1eeea']],
    halo: [['Gold', '#ffe9a8', '#ffe9a8'], ['White', '#f7f7ff', '#f7f7ff'], ['Red', '#ff6a5a', '#ff6a5a'], ['Blue', '#9ad8ff', '#9ad8ff']],
  },
  face: {
    slim: [['Black', '#17141c'], ['Red', '#b3222a'], ['White', '#f1eeea'], ['Tortoise', '#7a4a2a']],
    wrap: [['Silver', '#c9c4d2'], ['Black', '#1d1b20'], ['Orange', '#ee7a2c'], ['Blue', '#4a8ad8'], ['Pink', '#ee8fb0']],
    veil: [['Crystal', '#e9eef5'], ['Black', '#3a3740'], ['Gold', '#f0c24a'], ['Red', '#c4262c']],
    heart: [['Pink', '#d94f70'], ['Red', '#c4262c'], ['Black', '#1d1b20'], ['White', '#f7efe2'], ['Yellow', '#f2c02c']],
  },
};

// Which place in your look remembers the version of a thing
export const VER = { top: 'topV', pants: 'pantsV', shoes: 'shoeV', extra: 'extraV', hat: 'hatV', face: 'faceV' };
// ...and which places remember its colors
export const PAINT = { hat: ['hatC', 'hat2C'], face: ['faceC'], top: ['topC', 'top2C'], pants: ['pantsC', 'pants2C'], shoes: ['shoeC', 'soleC'], extra: ['extraC'] };
// Things that used to be sold on their own and are a version of something now: [new name, version]
export const OLD = { top: { molnblue: ['molnlong', 1], otterpink: ['otterhood', 1] }, shoes: { splitw: ['split', 1] } };
const last = (q) => (q && typeof q[q.length - 1] === 'object' ? q[q.length - 1] : null);
export const colorsOf = (q) => q.slice(1).filter((c) => typeof c === 'string');
// A version as a round dot: its colors, or the color of its paint
export function dotOf(q) { const c = colorsOf(q), d = last(q) || {}; return d.spl === 1 ? `conic-gradient(#d3242b, #f2b13c, #2c6a48, #2f5a86, ${c[0]} 80%, ${c[0]})` : `linear-gradient(135deg, ${c[0]} 50%, ${d.half || d.ink || c[2] || c[1] || c[0]} 50%)`; }
// What changes in your look when you pick a version: its number and its colors
export function coat(k, id, i = 0) { if (!VER[k]) return {}; const q = ((VERSIONS[k] || {})[id] || [])[i], o = { [VER[k]]: q ? i : 0 }; if (q) { const c = colorsOf(q); PAINT[k].forEach((f, j) => { if (c[j]) o[f] = c[j]; }); } return o; }
// A thing in one of its versions
const made = new Map();
export function inVersion(T, i) { const q = T && T.v && T.v[i | 0]; if (!q) return T; const d = last(q), key = T.v; if (!d && !q[3]) return T; let L = made.get(key); if (!L) made.set(key, L = []); return L[i | 0] || (L[i | 0] = { ...T, ...d, c: colorsOf(q) }); }
// Hangs the versions on the things. Their colors in the shop are the ones of the first version
export function hang(items) { for (const k in VERSIONS) for (const id in VERSIONS[k]) { const T = items[k][id], V = VERSIONS[k][id]; T.v = V; const c = colorsOf(V[0]); T.c = c.length > 1 ? c : c[0]; } return items; }
