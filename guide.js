/* Field rules for well plugging, summarized from KDHE's water well documents: Article 30 (regulations) and Article 12 (the act).
   Each line: heading, rule, section, PDF page, document id. To add a document, put the PDF in /reference, list it here and in sw.js. */
{
const R='ks-30',S='ks-12';
REF.start({
  base:'./',button:'KDHE Rules',hint:'tremie',
  note:'Short versions of the Kansas well plugging rules. Tap a rule to read the full wording. The work order may add site-specific instructions. Missouri jobs follow the MDNR rules shown on the job.',
  help:{section:'Well Plug'},
  docs:[
    {id:R,name:'Article 30: Water Well Construction and Plugging (June 2013)',short:'Article 30,',url:'reference/ks-article-30.pdf'},
    {id:S,name:'Article 12: Groundwater Exploration and Protection Act (May 2011), text copy',short:'Article 12,',url:'reference/ks-article-12.pdf'}],
  groups:[
  ['Every well',[
    ['Cut off the casing','Cut it 3 ft below ground and remove it.','28-30-7(a)(1)',14,R],
    ['Fill from the bottom up','Use at least the inside volume of the well.','28-30-7(a)(2)',14,R],
    ['Water pushed up the casing','Remove it before you add more material.','28-30-7(a)(4)',14,R],
    ['Water level to 6 ft','Compacted clay or grout only.','28-30-7(a)(6)',14,R],
    ['6 ft to 3 ft','Grout plug, in any cased well.','28-30-7(a)(3)',14,R],
    ['Top 3 ft','Compacted surface silt or clay.','28-30-7(a)(5)',14,R]]],
  ['By type of well',[
    ['Below the water level','In a well from an unconfined aquifer, washed sand and gravel or another approved material may fill from the bottom up to static water.','28-30-7(b)',14,R],
    ['Confined aquifer','Fill the whole well with grout through a tremie pipe, or set grout plugs at each confining layer. Read the full rule first.','28-30-7(c)',15,R],
    ['Open hole below ungrouted casing','Remove or perforate the top 20 ft of casing before plugging, in wells that reach a confined aquifer.','28-30-7(c)(3)',15,R],
    ['Dug well','Remove the lining to at least 5 ft down, then seal there with at least 6 inches of concrete and compacted soil above.','28-30-7(a)(3)(B)',14,R],
    ['Domestic or public supply well','Chlorinate any sand or gravel before it goes in.','28-30-7(a)(7)',14,R],
    ['Well in a basement','The basement floor counts as ground level.','28-30-6(m)',11,R],
    ['Sand point','Pull the drive pipe or leave it. If it stays, grout to 3 ft and cut it off at 3 ft. If it comes out, grout the hole to 3 ft. Soil goes on top.','28-30-6(r)',13,R]]],
  ['Test holes and borings',[
    ['Contaminated area','Grout the entire hole from the bottom up to 3 ft through a tremie pipe or similar method, then compacted soil.','28-30-7(d)',15,R],
    ['Deadline','Plug within 3 calendar days after testing or sampling ends.','28-30-7(d)(2)',16,R],
    ['Drill cuttings as fill','Only in holes 25 ft or less that don\'t reach an aquifer and aren\'t in a contaminated area.','28-30-7(d)(2)(C)',16,R],
    ['Cased test hole','Remove the casing if possible. If it won\'t come out, the annular space must be grouted too.','28-30-7(d)(1)',16,R]]],
  ['Grout and materials',[
    ['What counts as grout','Bentonite clay grout, cement grout, neat cement grout, or another material KDHE approves.','28-30-2(p)',3,R],
    ['Bentonite','Pellets, tablets or granular sodium bentonite are fine. Mixed grout must weigh at least 9.4 lb per gallon.','28-30-2(p)(1)',4,R],
    ['Never use','Bentonite made for drilling, or with organic polymers.','28-30-2(p)(1)(C)',4,R],
    ['Neat cement','One 94 lb bag of portland cement to 5 to 6 gallons of clean water.','28-30-2(p)(3)',4,R],
    ['Cement grout','The same mix plus an equal volume of sand, 2 mm or finer.','28-30-2(p)(2)',4,R],
    ['Toxic materials','Not allowed in plugging unless flushed out of the well before use.','28-30-6(k)',11,R]]],
  ['Records',[
    ['Plugging record','KDHE must have it within 30 days after the work is done.','82a-1212',6,S],
    ['What to write down','Amount, type and placement of the plugging material, plus the owner, legal description, static water level and casing details.','82a-1212',7,S],
    ['Landowner copy','The landowner gets the plugging report as well as KDHE.','28-30-4(a)(3)',8,R],
    ['KDHE inspections','KDHE may inspect a well at any reasonable time, including during plugging.','82a-1205(c)',3,S],
    ['Penalties','Up to $5,000 for each violation, and each day it continues counts as another.','82a-1216',8,S]]],
  ['Equus Beds GMD 2 sites only',[
    ['Notice','The owner notifies the district within 48 hours before plugging. Check with the office that this was done.','28-30-201(b)',22,R],
    ['Write down first','Well location, diameter, static water level and total depth.','28-30-202(c)(1)',23,R],
    ['Clear the well','Take out pumps, tubing and debris. Free any bridge or blockage before adding more material.','28-30-202(c)(3)-(4)',23,R],
    ['Disinfect','Before any material goes in. The table gives ounces of bleach per foot of water.','28-30-205',28,R],
    ['Grout','From the bottom to 3 ft below ground. Sand or fine gravel is allowed only in a cased well in a single unconfined aquifer, up to static water or 6 ft, whichever is deeper.','28-30-202(c)(8) and (d)',24,R],
    ['Annular space','The outside of the casing may need grout too. It depends on whether the well was built before or after May 1, 1983.','28-30-203',25,R],
    ['If you stop part way','Secure the opening so nothing gets in.','28-30-202(c)(6)',23,R]]]]
});
}
