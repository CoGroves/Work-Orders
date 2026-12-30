MK.start({title:'Make a drilling log job link',short:'Drilling Log',tag:'drilling-log',list:'borings',one:'boring',many:'borings',
  hint:'The site\'s LSA, RBCA or well installation work order.',
  fields:[{k:'gwDepth',l:'Expected groundwater depth (ft)'},{k:'soil',l:'Soil analytical'},{k:'maxSoil',l:'Maximum soil samples'},{k:'shelby',l:'Shelby tubes'},{k:'waste',l:'Soil waste disposal'},{k:'geos',l:'Geologist choices, separated by ;'},{k:'drillers',l:'Driller choices, separated by ;'}],
  cols:[{k:'id',l:'ID'},{k:'type',l:'Type',o:[['MW','Monitoring well'],['SB','Soil boring']]},{k:'tdPlan',l:'Planned depth (ft)'}],
  blank:()=>({id:'',type:'MW',tdPlan:''}),
  parse(wb,W){
    const h=W.exact('DRILLING'),g=l=>{const r=h<0?-1:W.find(l,6,h,h+6);return r<0?'':W.t(r,7)},a=l=>{const r=h<0?-1:W.find(l,0,h,h+6);return r<0?'':MK.na(W.t(r,1))};
    const nw=parseInt(g('Number of Wells'))||0,nb=parseInt(g('Number of Soil Borings'))||0,each=s=>{const m=s.match(/[\d.]+/);return m?m[0]:''},wd=each(g('Well depth')),bd=each(g('Boring depth'));
    const borings=[];for(let i=1;i<=Math.min(nb,60);i++)borings.push({id:'SB'+i,type:'SB',tdPlan:bd});for(let i=1;i<=Math.min(nw,60);i++)borings.push({id:'MW'+i,type:'MW',tdPlan:wd});
    /* initials printed on the drilling log tab */
    const G=MK.sheet(wb,'Drilling'),who=l=>{const r=G?G.find(l):-1;return r<0?'':(G.t(r,0)+' '+G.t(r,1)+' '+G.t(r,2)).replace(new RegExp('^'+l+':?','i'),'').match(/\b[A-Z]{2,3}\b/g)?.join('; ')||''};
    return{geos:who('Geologist'),drillers:who('Driller'),borings,gwDepth:a('Groundwater Depth').replace(/\s*(ft|')$/i,''),soil:a('Soil Analytical'),maxSoil:a('Maximum soil'),shelby:a('Shelby'),waste:a('Soil Waste'),
      _warn:h<0?['This work order has no drilling section showing. Add the borings here, or pick a different work order.']:borings.length?['The work order gives how many wells and borings, not their names. Check the IDs above against the map.']:['No well or boring counts found in the drilling section. Add them here.']};
  },
  warn(j){const o=[];if(!j.site)o.push('Site name is blank.');const m=j.borings.filter(b=>b.id&&!b.tdPlan).map(b=>b.id);if(m.length)o.push('No planned depth for '+m.join(', ')+'.');return o}
});
