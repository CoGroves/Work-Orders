/* Field rules for groundwater sampling, summarized from the KDHE Monitoring RFP, Revision 8 (April 2019).
   Each line: heading, rule, section, PDF page. To add a document, put the PDF in /reference, list it here and in sw.js. */
REF.start({
  button:'RFP Guide',help:{section:'GW Sampling'},
  note:'Short versions of the KDHE Monitoring RFP. Tap a rule to read the full wording. The work order may add site-specific instructions.',
  docs:[{id:'mon-rfp-8',name:'KDHE Monitoring RFP, Revision 8 (April 2019)',short:'RFP',url:'../reference/mon-rfp-rev8.pdf'}],
  groups:[
  ['Call right away',[
    ['Drinking water well','Notify the KDHE project manager immediately if contamination is detected in a public or private drinking water well, or the well is in danger of being impacted.','3.1.5',11],
    ['Damaged monitoring well','Call KDHE if a damaged well is a significant threat to the aquifer or a hazard.','3.1.5',11],
    ['Can\'t purge 3 volumes, or the well won\'t recover','Write the recharge rate in the field notes and contact the KDHE project manager for guidance.','3.3.2.7',13]]],
  ['Finding and gauging wells',[
    ['Can\'t find a well','Try a metal detector, magnetometer or other locator, and the survey data. Write down what you tried.','3.3.2.2',12],
    ['Where to measure','Gauge water and LNAPL from the north side of the top of casing, or the marked survey point, to 0.01 ft.','3.3.2.5',12],
    ['Total depth','Measure it in every monitoring well at every event. It sets the purge volume.','3.3.2.6',13],
    ['Dry well','Record the current measured total depth along with the dry reading.','3.3.2.5',13],
    ['Water above the screen','Note it in the field notes.','3.3.2.5',13]]],
  ['Purging and sampling',[
    ['Well order','Work from least to most contaminated, based on past results.','3.3.2.6',13],
    ['Purge volume','Remove about 3 casing volumes before sampling.','3.3.2.6',13],
    ['After purging','Gauge again. Water should be back as close as possible to static before you sample. Record both water levels. Larsen\'s target is at least 90% of the water back, except in wells bailed dry.','3.3.2.6',13],
    ['Well bailed dry','Wait at least 2 hours after purging and sample within 24 hours. This is from KDHE SOP BER-01, which the RFP says to follow.','3.3.2.8',13],
    ['HydraSleeve wells','The RFP lists no-purge samplers under costs but gives no separate field steps for them. Follow the work order, and ask the office if it isn\'t clear.','6.17',22],
    ['Gloves and decon','Wear disposable gloves and change them between wells. Decontaminate shared equipment, including the part of the tape that touched the well.','3.3.2.8',13],
    ['Timing','Collect all groundwater samples for a site within the same 24 hours.','3.3.2.9',13],
    ['New bailers','Install new bailers and twine in wells to be sampled at the first event of each scope of work. Not needed in wells that are only gauged, not opened, or have measurable LNAPL. Note how many you installed.','3.3.2.3',12]]],
  ['LNAPL (product)',[
    ['0.01 ft or more','Don\'t collect a groundwater sample for the lab. Record thickness, color, odor, viscosity and the suspected fuel type.','3.3.2.10',13],
    ['Found for the first time','The facility owner must be told. Note in the field notes that they were.','3.3.2.10',13],
    ['LNAPL removal','Only when it is in the scope. Collect groundwater samples first. After removing product, take out at least 5 gallons of wastewater from each impacted well.','3.4.1',15],
    ['Absorbent socks','Only if pre-approved. Change a sock when more than 50% of its length is impacted.','3.4.1',15]]],
  ['Samples and coolers',[
    ['Sample labels','Project name, sampling technician, well ID, date and time collected.','3.3.2.13',14],
    ['Trip blanks','One in each cooler with groundwater samples for VOCs. Not required for containers with samples for LRH, MRH, HRH or PAHs, or with only soil samples.','3.3.2.14',14],
    ['LNAPL samples','Ship them in a separate container from groundwater samples.','3.3.2.13',14]]],
  ['Before you leave',[
    ['Domestic wells','A Domestic Well Contact Form goes with the first monitoring report. It is needed again for a renewed scope of work, or if the contact or well use changes.','Appendix 3',38],
    ['Well tags','Put a locking black tag on each J-plug after gauging or sampling, and record the number.','3.3.2.16',14],
    ['Small repairs','Be ready to fix bolts, J-plugs, lids and gaskets on the spot. Write each repair in the notes and on the event summary form, or it won\'t be reimbursed.','3.3.2.4',12],
    ['Wastewater','Never store it on site.','3.3.3',14],
    ['Field notes','Include arrival time, the time of each sample, departure time, and the technician\'s name and signature.','Attachment E, Appendix 2',38],
    ['Event summary form','Fill it out in the field and sign it. It goes with every invoice.','Attachment B',26]]],
  ['Scheduling',[
    ['Notify KDHE','At least 7 days ahead for half of the monitoring events and for all add-scope field work.','4.2.1',17],
    ['Work days','Field work is done during normal business hours, Monday through Friday.','4.2.2',17]]]]
});
