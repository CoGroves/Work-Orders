/* Field rules for drilling and probing, summarized from KDHE's LSA RFP (Rev. 15), Probe Survey RFP (Rev. 2) and Limited KRBCA Report Format (Ver. 3).
   Each line: heading, rule, section, PDF page, document id. To add a document, put the PDF in /reference, list it here and in sw.js. */
{
const L='lsa-15',P='probe-2',K='krbca-3';
REF.start({
  button:'RFP Guide',hint:'screen length',
  note:'Short versions of KDHE\'s rules for drilling, probing and well installation. Tap a rule to read the full wording. The work order and the KDHE project manager may add site-specific instructions.',
  help:{section:'Drilling Log'},
  docs:[
    {id:L,name:'LSA RFP, Revision 15 (March 2021)',short:'LSA RFP',url:'../reference/lsa-rfp-rev15.pdf'},
    {id:P,name:'Probe Survey RFP, Revision 2 (February 2016)',short:'Probe RFP',url:'../reference/probe-rfp-rev2.pdf'},
    {id:K,name:'Limited KRBCA Report Format, Version 3 (April 2019)',short:'KRBCA Format',url:'../reference/krbca-format-ver3.pdf'}],
  groups:[
  ['Which document applies',[
    ['LSA jobs','Follow the LSA RFP for drilling, soil sampling, well installation and field notes.','3.3',11,L],
    ['KRBCA jobs','Field work follows the LSA RFP. The KRBCA document covers the report, including what each log and photo must show.','introduction',3,K],
    ['Probe surveys','Follow the Probe Survey RFP. It sends you to the LSA RFP for the soil sampling intervals.','3.3.4.1',5,P]]],
  ['Call the KDHE project manager',[
    ['A utility or other property is damaged','Call the office right away. KDHE\'s District and Topeka offices must be told immediately what happened and which utility is affected.','3.3.9.2',19,L],
    ['Well would be less than 15 ft deep','Contact the project manager before installing it.','3.3.4.7',14,L],
    ['Can\'t tell where the saturated zone is','Contact the project manager. Don\'t rely on the static water level alone.','3.3.7.1',16,L],
    ['Monitoring well is dry or can\'t be reached','Tell the project manager before sampling the site. KDHE may not pay for sampling, or for a second trip, without approval.','3.3.7.5',17,L],
    ['Contamination in a drinking water well','Notify the project manager or their supervisor by phone as soon as possible.','3.3.7.5',17,L],
    ['Change in drilling method or well design','Both need KDHE\'s written approval. Call the office first.','3.3.2.1 and 3.3.4.4',11,L]]],
  ['Drilling',[
    ['Field geologist','Must be on site for all drilling and well completion, and logs lithology, moisture, odor and signs of contamination from surface to total depth.','3.3.3.3',12,L],
    ['Hollow stem augers','Required for monitoring wells unless KDHE approved another method in writing. Solid flight augers are allowed where direct push already collected continuous soil samples down to groundwater.','3.3.2.1',11,L],
    ['Direct push','Allowed for soil and hydrologic sample borings. Allowed for monitoring wells if the rig can turn the right size augers.','3.3.2.2',11,L],
    ['Rig torque, hollow stem','Static water 40 ft or less: 3,000 ft-lb. 40 to 70 ft: 5,500. 70 to 100 ft: 7,000. Deeper than 100 ft: 10,000.','3.3.2.5',12,L],
    ['Contaminated down to groundwater','Complete the boring as a permanent monitoring well, if the spacing between wells suits the investigation.','3.3.3.1',12,L],
    ['When to stop a soil boring','Stop once the last unsaturated lab sample, or the required geotechnical samples, are collected.','3.3.7.4',16,L]]],
  ['Soil samples',[
    ['Continuous sampling','Sample continuously until the saturated zone. Use sand catchers if sand won\'t stay in the sampler.','3.3.7.1',15,L],
    ['Which 2 ft to send','In each 5 ft interval, take the field screening and lab samples from the same 2 ft, the most contaminated part.','3.3.7.1',15,L],
    ['Intervals','0-1, 1-5, 5-10, 10-15, 15-20 and 20-25 ft. Stay inside one interval. KDHE won\'t pay for a 4-6 ft sample.','3.3.7.1',16,L],
    ['0-1 ft surface sample','Only where people could be exposed to the surface soil. Skip it under concrete or asphalt, or where the gravel is thicker than 6 inches.','3.3.7.1',16,L],
    ['Last sample','Take it right above the capillary fringe, or at the bottom of the hole.','3.3.7.1',16,L],
    ['Deeper than 25 ft','Keep screening every 5 ft until the saturated zone. These are field screening only.','3.3.7.1',16,L],
    ['PID headspace','Fill a clean quart jar or bag half full and seal it. Let it warm to 70°F for at least 15 minutes, and test within 60. Never reuse bags.','3.3.7.3',16,L],
    ['Two separate samples','The headspace sample never goes to the lab. Put the lab half straight into its lab container.','3.3.3.5',12,L],
    ['Geotech samples','Use two separate borings, in soil like the contaminated zone but in a clean part of the site.','3.3.5',14,L]]],
  ['Installing a monitoring well',[
    ['Hole size','At least 4 inches bigger than the outside of the casing. For 2" PVC that is about 6.4".','3.3.3.2',12,L],
    ['Casing size','2" inside diameter or larger if the well is under 100 ft deep. 4" or larger at 100 ft or more.','3.3.4.5',13,L],
    ['Screen length','By groundwater depth: under 25 ft, 10 ft. 25-49 ft, 15 ft. 50-74 ft, 20 ft. 75-100 ft, 25 ft. Over 100 ft, 30 ft. Unless the site information says otherwise.','3.3.4.6',13,L],
    ['Screen placement','Half above and half below static water, unless KDHE says otherwise.','3.3.4.6',13,L],
    ['Well depth','On underground tank sites, the well must go below the tank basin.','3.3.4.7',14,L],
    ['Bentonite seal','2 ft of chips or pellets on top of the sand. Add at least 5 gallons of water for every 50 lb bag, after each bag.','3.3.4.4',13,L],
    ['Grout above the seal','Seal at 40 ft or shallower: hydrated bentonite, flowable bentonite grout or cement bentonite grout. Deeper than 40 ft: pump flowable grout through a tremie. No neat cement.','3.3.4.4',13,L],
    ['How far down to grout','From ground surface to at least 20 ft, or 5 ft into the first clay or shale, whichever is deeper. Shallow groundwater can change this. Note any change on the WWC-5.','Attachment A',45,L],
    ['Casing joints','No glue or solvent.','Attachment A',45,L],
    ['Pad and flush mount','Pad at least 24" x 24". Vault at least 6" across for 2" casing, 8" for 4". See the drawing.','Attachment A',47,L],
    ['Flush mount location','Allowed without a waiver in roads, sidewalks, driveways, parking lots and other heavy traffic areas. Anywhere else needs a KDHE waiver first.','Attachment A',48,L],
    ['Cover and tag','Keep every well securely covered until it is completed, and put on the black locking tag before you leave.','3.3.4.2 and 6.35',43,L]]],
  ['Developing and sampling new wells',[
    ['Development','Within 24 hours after completion. Remove all the water you added plus 5 well volumes, counting the water in the sand pack. Surge the screen.','6.36',43,L],
    ['Well volume','The worksheet and the gallons-per-foot table are in Attachment C.','Attachment C',52,L],
    ['Sampling later','If you don\'t sample right after development, purge 3 casing volumes first. Measure static water before removing water and again before sampling.','3.3.4.9',14,L],
    ['Timing','Collect all groundwater samples within the same 24 hours.','3.3.7.5',17,L],
    ['LNAPL in the well','Don\'t collect a groundwater sample. Record thickness, color, odor, viscosity and the suspected fuel. Ship the LNAPL sample in its own container.','3.3.7.6',18,L],
    ['Trip blank','One in each cooler with groundwater samples for VOCs. Not needed with only LRH, MRH, HRH or PAH samples, or only soil.','3.3.7.5',17,L]]],
  ['Probe surveys',[
    ['Soil','Sample continuously until groundwater, unless KDHE directs otherwise. Use a closed-piston or closed-tube sampler.','3.3.2',5,P],
    ['How many lab samples','Check the work order. Some surveys use the LSA intervals. Others send only two: the highest reading from each of two probes.','3.3.4.3',6,P],
    ['Groundwater','If KDHE directs it, one sample from each probe. None if there is LNAPL.','3.3.4.4',6,P],
    ['Plugging probes','Fill from the bottom of the hole to the surface with approved grout, and restore the surface.','3.3.3.2',5,P],
    ['EC, LIF, MIP and HPT probes','How KDHE wants these run is in Attachment F of the LSA RFP.','Attachment F',60,L]]],
  ['Plugging, waste and cleanup',[
    ['Plugging soil borings','Grout from the bottom up to 3 ft, then compacted soil. Treat every Trust Fund site as contaminated until its investigation is done, so drill cuttings can\'t be used as fill.','3.3.6.1',15,L],
    ['Deeper than 50 ft','Place the grout through a tremie pipe or a similar method.','Attachment B',50,L],
    ['Cuttings','When spread on site: 6 inches or thinner, and away from storm drains and open holes. Product-soaked soil is not approved for this. No containers of cuttings left on site.','6.5 and 6.18',37,L],
    ['Wastewater','Never store it on site.','6.5',38,L],
    ['Property damage','Must be put back to original condition within 30 days. Landscaping needs a landscape professional.','3.3.9',19,L]]],
  ['Logs, notes and photos',[
    ['What each log needs','Site name and project code, boring ID, date, driller and geologist, rig and method, sampler length and diameter, hole and casing size, PID at depth, soil description, where it got saturated, sample intervals, and the well diagram or plugging intervals.','4.4.4, Section 4.0',32,L],
    ['Soil descriptions','Use USCS. Include color, texture, sorting, grain size and shape, organics, staining, odor, and moisture (dry, moist, saturated).','4.4.4, Section 4.0',32,L],
    ['Potholing','If the hole was potholed on a different day than the well went in, write down that date.','4.4.4, Section 4.0',32,L],
    ['Field notes','Sign each page as you go. Write the time each boring was started, completed, developed, purged, sampled and measured.','Appendix 4',34,L],
    ['Photos, LSA','One of each new well, two of the whole facility from different directions, two of the tank basin or source area, and one of soil spread on site.','4.4.4, Section 5.0',32,L],
    ['Photos, KRBCA','Two different wells, one of them with the iron cap off so the waterproof cap and numbered lock show. Two of the facility, two of the source area and two of soil spread on site. The app asks for a pad photo and a lid-off photo of every well, which covers the well photos.','Section 5.0',13,K],
    ['Water levels, KRBCA','Measure all of them under static conditions within the same 24 hours.','Table 2.3',6,K]]],
  ['Before the job',[
    ['Access','Written permission is needed for every property and easement before equipment arrives.','3.3.8.1',18,L],
    ['Notice','KDHE, the owner and tenants get at least 7 days\' notice. Report any schedule change the same way.','4.3',23,L],
    ['Field Work Plan','Use the equipment, methods and people named in the approved plan. Changes need KDHE\'s written approval.','4.2',23,L]]]]
});
}
