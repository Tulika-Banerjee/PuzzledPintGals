// IDs match the named walking destinations. Historic hunt saves used 1–3.
export const giftArchivePlaces = ['aquarium','tech','lake'];

const streetStudies = [
  ['fox','Fox Theatre','Marquee study','A projecting marquee over the sidewalk.','Look for the deep entrance arches beneath the sign.','The vertical sign makes the theatre easy to spot along the street.'],
  ['bank','Bank of America Plaza','Skyline study','The crown sits high above the rest of Midtown.','The corner profile narrows beneath the open spire.','Look up from the sidewalk to see how the crown frames the sky.'],
  ['stadium','Mercedes-Benz Stadium','Roof study','Angled panels fold around the stadium.','The sloping roof planes create a different silhouette from each approach.','The illuminated entrance provides a horizontal edge beneath the roof.'],
  ['atlantic','One Atlantic Center','Crown study','A pointed crown tops the narrow tower.','The stepped upper sections lead the eye toward the spire.','From street level, the vertical window lines draw the eye upward.'],
  ['mccamish','McCamish Pavilion','Dome study','The roof curves down toward a broad entrance.','Evenly spaced ribs follow the curve of the dome.','Look for the low profile of the pavilion between taller buildings.'],
  ['peachtree','191 Peachtree','Twin crown study','Two roof lanterns mark the top of the tower.','The matching peaks stand out above the regular window grid.','The symmetrical crown is easiest to pick out from across the street.'],
  ['westin','Westin Peachtree Plaza','Round tower study','A cylinder rises above the neighboring blocks.','A continuous row of windows follows the curve of the glass.','The wider band at the top makes the silhouette recognizable from a distance.'],
  ['park','Piedmont Park','Path study','The walks curve around the open lawn.','From the gazebo, look past the trees toward the lake.','The winding paths open up a view of the Midtown skyline.'],
  ['promenade','Promenade Tower','Roofline study','A sloping crown cuts across the sky.','The dark glass emphasizes the angle at the top of the tower.','The roofline is easiest to read from across the intersection.'],
  ['symphony','1180 Peachtree','Fin study','Two slim fins continue upward past the roof.','The vertical lines on the glass carry up toward the crown.','Look for the two tips when following the Peachtree corridor.'],
  ['truist','Truist Plaza','Setback study','The upper floors step back from the main tower.','The broad gridded faces narrow near the top.','The stepped silhouette is clearer from the far side of the block.'],
  ['museum','High Museum of Art','Ramp study','A pale ramp curves up beside the entrance.','The smooth white exterior catches the light differently from the neighboring brick buildings.','Follow the ramp to see how it wraps around the gallery volumes.'],
  ['market','Ponce City Market','Warehouse study','Long rows of windows repeat across the brick façade.','The broad entrance breaks up the steady rhythm of the windows.','The rooftop sign helps pick the building out at the end of the street.'],
  ['cafe','Café Intermezzo','Terrace study','Tables and chairs spill out onto the terrace.','The awning and terrace lights frame the café entrance.','From the pavement you can see the tables arranged along the storefront.'],
];

export const archivePlaces = {
  aquarium: {
    place:'aquarium', title:'Georgia Aquarium', sketch:0, study:'glass', studyLabel:'Glass and canopy',
    label:'Entrance study', marginNote:'A sweeping canopy in front of the glass.',
    annotation:'Follow the long curve of the canopy across the face of the building.',
    notes:['Construction began in May 2003.', 'The first visitors arrived in November 2005.'],
  },
  tech: {
    place:'tower', title:'Tech Tower', sketch:1, study:'tower', studyLabel:'Letter study',
    label:'Campus study', marginNote:'Roofline, window arches, and a detail from the sign.',
    annotation:'The letter inset follows the corners and depth of the tower sign.',
    notes:['The original academic building was completed in 1888.', 'The illuminated letters face all four points of the compass.'],
  },
  lake: {
    place:'lake', title:'Lake Clara Meer', sketch:2, study:'reeds', studyLabel:'A closer look at the lake',
    label:'Lakeside study', marginNote:'Reeds and waterfowl at the edge of the lake.',
    annotation:'The reeds and waterfowl are drawn from the edge of the bridge.',
    notes:['The lake was enlarged and named Clara Meer for the 1895 exposition.', 'Look for geese paddling past the wooden footbridge.'],
  },
  ...Object.fromEntries(streetStudies.map(([id,title,label,note,annotation,secondNote], index)=>[id,{
    place:id, title, label, marginNote:note, annotation,
    notes:[secondNote],
    plate:index,
  }])),
};
