const original = {
  name:'Detective', coat:'#34504b', seam:'#46655b', wool:'#393d44', bag:'#75513a',
  accent:'#baa173', hat:'#e9d7b4', style:'deerstalker', hair:'long', charm:'', glasses:false,
  silhouette:'classic', carry:'sling', scarf:'#a18467',
};

const outfits = {
  upasana: { name:'Upasana', coat:'#994b4d', seam:'#b06459', wool:'#494552', bag:'#8d5c4a',
    accent:'#e3c4a0', hat:'#f2dfba', style:'baker', hair:'shoulder-long', charm:'whisk',
    silhouette:'tailored', carry:'canvas', scarf:'#f0cfb2' },
  ramyani: { name:'Ramyani', coat:'#74513f', seam:'#9a6b4a', wool:'#443e46', bag:'#a07852',
    accent:'#efc986', hat:'#af845d', style:'deerstalker', hair:'medium-braid', charm:'coffee', glasses:'sunglasses',
    silhouette:'trench', carry:'sling', scarf:'#cc8c51' },
  priya: { name:'Priya', coat:'#647984', seam:'#7a96a0', wool:'#3d4957', bag:'#8b5745',
    accent:'#efd6b9', hat:'#a26c79', style:'beanie', hair:'medium-waves', charm:'paw',
    silhouette:'puffer', carry:'satchel', scarf:'#bf7f8a' },
  savani: { name:'Savani', coat:'#655579', seam:'#8e719d', wool:'#464051', bag:'#765973',
    accent:'#e2c0ac', hat:'#8e5370', style:'beret', hair:'curls', charm:'puzzle', glasses:'clear',
    silhouette:'cape', carry:'book', scarf:'#bd9abe' },
  shreya: { name:'Shreya', coat:'#3e645a', seam:'#618575', wool:'#394b49', bag:'#cf8c56',
    accent:'#dfb273', hat:'#c59061', style:'trail', hair:'medium-layered', charm:'rock',
    silhouette:'trail', carry:'climbing pack', scarf:'#cd9354' },
};

export function detectiveAppearance(friend) {
  return { ...original, ...outfits[friend] };
}
