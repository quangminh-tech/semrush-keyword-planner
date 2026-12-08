(function (root) {
  'use strict';
  const seo = typeof module !== 'undefined' ? require('./engine.js') : root.SEO;
  const encoder = new TextEncoder();
  const xml = value => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const decorator = fn => (value) => ({value,style:fn(value)});
  const kdCell = decorator(v=>v==null?0:v<=29?4:v<=49?5:6);
  const decl = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const sheetNS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const relNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  function column(n) {
    let name='';
    while(n>=0){name=String.fromCharCode(65+n%26)+name;n=Math.floor(n/26)-1;}
    return name;
  }

  function worksheet(spec) {
    const [name,headers,widths,data] = spec;
    const lastColumn=column(headers.length-1);
    const formatted = [headers,...data].map((row,index) => {
      const cells = row.map((entry,i) => {
        const value = entry && typeof entry==='object' ? entry.value : entry;
        const style = index===0 ? 1 : entry && typeof entry==='object' && entry.style ? entry.style : typeof value==='number' ? 3 : 2;
        if (value==null || value==='') return '';
        const ref = column(i)+(index+1);
        if (typeof value==='number') return '<c r="'+ref+'" s="'+style+'"><v>'+value+'</v></c>';
        return '<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+xml(String(value).slice(0,32760))+'</t></is></c>';
      }).join('');
      let height=32;
      if(index>0) {
        const lines=row.reduce((max,value,i)=>{
          if(typeof value!=='string') return max;
          return Math.max(max,value.split('\n').reduce((total,line)=>total+Math.max(1,Math.ceil(line.length/(widths[i]*0.9))),0));
        },1);
        height=Math.min(150,Math.max(21,lines*15+7));
      }
      return '<row r="'+(index+1)+'" ht="'+height+'" customHeight="1">'+cells+'</row>';
    }).join('');
    return decl+'<worksheet xmlns="'+sheetNS+'"><sheetPr><tabColor rgb="'+(name==='Tổng quan'?'FFDB6D3E':'FF27624F')+'"/></sheetPr><dimension ref="A1:'+lastColumn+(data.length+1)+'"/><sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="21"/><cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'+formatted+'</sheetData>'+(data.length>0?'<autoFilter ref="A1:'+lastColumn+(data.length+1)+'"/>':'')+'</worksheet>';
  }
  const styles = decl+'<styleSheet xmlns="'+sheetNS+'"><fonts count="2"><font><sz val="11"/><color rgb="FF172D26"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF174538"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDEF2E6"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFAEDCF"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFDBD1"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>'+[3,4,5].map(fill=>'<xf numFmtId="0" fontId="0" fillId="'+fill+'" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  const crcTable = Uint32Array.from({length:256},(_,n)=>{
    for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;
    return n>>>0;
  });
  function zip(files) {
    const parts=[], directory=[];
    let offset=0, size=0;
    for(const [name,text] of Object.entries(files)) {
      const bytes=encoder.encode(text), path=encoder.encode(name);
      let crc=0xffffffff;
      for(const b of bytes) crc=crcTable[(crc^b)&255]^(crc>>>8);
      crc=(crc^0xffffffff)>>>0;
      const local=new Uint8Array(30+path.length), l=new DataView(local.buffer);
      l.setUint32(0,0x04034b50,true); l.setUint16(4,20,true); l.setUint16(12,33,true); l.setUint32(14,crc,true); l.setUint32(18,bytes.length,true); l.setUint32(22,bytes.length,true); l.setUint16(26,path.length,true); local.set(path,30);
      const central=new Uint8Array(46+path.length), c=new DataView(central.buffer);
      c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(14,33,true); c.setUint32(16,crc,true); c.setUint32(20,bytes.length,true); c.setUint32(24,bytes.length,true); c.setUint16(28,path.length,true); c.setUint32(42,offset,true); central.set(path,46);
      parts.push(local,bytes); directory.push(central); offset+=local.length+bytes.length; size+=central.length;
    }
    const end=new Uint8Array(22), e=new DataView(end.buffer);
    e.setUint32(0,0x06054b50,true); e.setUint16(8,directory.length,true); e.setUint16(10,directory.length,true); e.setUint32(12,size,true); e.setUint32(16,offset,true);
    const out=new Uint8Array(offset+size+22);
    let start=0;
    for(const part of [...parts,...directory,end]) {out.set(part,start);start+=part.length;}
    return out;
  }
  function sheets(project, rows, scope) {
    const full=seo.groupRows(project.rows,project.groups,project.assignments);
    const byId=Object.fromEntries(full.map(g=>[g.id,g]));
    const included=new Set(rows.map(r=>r.id));
    const scoped=full.filter(g=>g.rows.some(r=>included.has(r.id))).map(g=>({...g,visible:g.rows.filter(r=>included.has(r.id))}));
    const summary=new Map();
    for(const g of scoped) {
      const key=JSON.stringify([g.pillar,g.subpillar]);
      if(!summary.has(key)) summary.set(key,[g.pillar,g.subpillar,0,0,0,0,0]);
      const values=summary.get(key);
      values[2]+=g.visible.length; values[3]+=seo.sum(g.visible); values[4]+=g.state==='Đề xuất triển khai'?1:0; values[5]+=g.state==='Theo dõi'?1:0; values[6]+=g.state==='Cần duyệt'?1:0;
    }
    const active=new Set(scoped.map(g=>g.main.keyword));
    const themes=new Set(scoped.map(g=>JSON.stringify([g.pillar,g.subpillar])));
    const extension=[...(project.aiIdeas||[]),...seo.ideaRows(full,project.rows).filter(i=>!(project.aiIdeas||[]).some(a=>seo.norm(a.keyword)===seo.norm(i.keyword)))].filter(i=>scope==='Toàn bộ' || active.has(i.source) || themes.has(JSON.stringify([i.pillar,i.subpillar])));
    const priorityRank = value => value.startsWith('P1') ? 0 : value.startsWith('P2') ? 1 : value==='Cần xác minh số liệu' ? 3 : 2;
    const articles = scoped.filter(g=>g.state==='Đề xuất triển khai').sort((a,b)=>priorityRank(a.priority)-priorityRank(b.priority) || (b.main.volume ?? -1)-(a.main.volume ?? -1));
    const watch = scoped.filter(g=>g.state!=='Đề xuất triển khai');
    const briefColumns = ['Pillar','Subpillar','Tiêu đề đề xuất','Định dạng','Ưu tiên','Từ khóa chính','Volume chính','KD chính','Volume cụm (lọc)','Số từ khóa (lọc)','KD TB (cả cụm)','Từ khóa phụ (cả cụm)','URL gợi ý','Mục tiêu','Dàn ý H2','FAQ gợi ý','CTA','Liên kết nội bộ','Ghi chú kiểm chứng'];
    const briefs = articles.map(g=>{
      const brief=seo.planArticle(g,full);
      return [g.pillar,g.subpillar,g.title,g.type,g.priority,g.main.keyword,g.main.volume,kdCell(g.main.kd),seo.sum(g.visible),g.visible.length,kdCell(g.average),g.secondary.map(r=>r.keyword).join('\n'),brief.path,brief.goal,brief.sections.split('|').map(v=>v.trim()).filter(Boolean).join('\n'),brief.faq.split('|').map(v=>v.trim()).filter(Boolean).join('\n'),brief.cta,brief.links,brief.notes];
    });
    return [
      ['Tổng quan',['Chỉ số / quy ước','Giá trị'],[34,105],[
        ['Nguồn',project.source],['Phạm vi',scope],['Từ khóa xuất',rows.length],['Tổng Volume theo truy vấn',seo.sum(rows)],['Từ khóa thiếu KD',rows.filter(r=>r.kd===null).length],
        ['Pillar',new Set(scoped.map(g=>g.pillar)).size],['Subpillar',summary.size],['Bài / trang đề xuất',articles.length],['Nhóm theo dõi / cần duyệt',watch.length],['Từ khóa mở rộng',extension.length],['Dòng trùng đã gộp',project.duplicates||0],['Dòng trống đã bỏ',project.ignored||0],
        ['Volume','Tổng Volume cộng theo từng truy vấn nguồn. Các biến thể tìm kiếm có thể chồng lấp nhu cầu.'],
        ['KD','Giữ nguyên theo Semrush. KD trung bình chỉ tính trên từ khóa có KD. Ô trống biểu thị thiếu dữ liệu.'],
        ['Ưu tiên triển khai','P1 cho trang thương hiệu hoặc Volume chính ≥100 và KD ≤29. P2 cho Volume chính ≥30 và KD ≤49. P3 cho phần còn lại. Thiếu dữ liệu đầu vào được gắn nhãn xác minh.'],
        ['Đề bài & phạm vi lọc','Excel giữ từ khóa chính, bộ từ khóa phụ và dàn ý của cụm đầy đủ. Chỉ số Volume cụm và số từ khóa thay đổi theo bộ lọc.'],
        ['Xác minh trước khi xuất bản','Nhóm và URL là đề xuất theo chủ đề/intent. Rà SERP, giá, địa chỉ và trang hiện có trước khi giao bài.'],
        ['Gợi ý mở rộng','Dùng các gợi ý để tra Semrush. Các từ khóa mở rộng chưa có Volume hoặc KD.']
      ]],
      ['Pillar và Subpillar',['Pillar','Subpillar','Từ khóa','Tổng Volume','Bài / trang','Theo dõi','Cần duyệt'],[38,39,13,16,15,13,13],[...summary.values()].sort((a,b)=>b[3]-a[3])],
      ['Từ khóa',['ID','Từ khóa Semrush','Intent Semrush','Volume','KD','CPC (USD)','Competitive Density','Pillar','Subpillar','Nhóm / URL','Vai trò','Trạng thái','SERP Features','Trend','Number of Results'],[9,48,33,13,10,13,20,35,35,57,15,24,55,44,21],rows.map(r=>{
        const g=byId[project.assignments[r.id]];
        return [r.id,r.keyword,r.intent,r.volume,kdCell(r.kd),r.cpc,r.density,g.pillar,g.subpillar,g.title,g.main.id===r.id?'Chính':'Phụ',g.state,r.serp,r.trend,r.results];
      })],
      ['Đề bài chi tiết',briefColumns,[36,34,56,21,24,47,15,13,17,17,16,47,41,52,52,53,47,56,59],briefs],
      ['Theo dõi và duyệt',['Pillar','Subpillar','Nhóm','Trạng thái','Từ khóa chính','Volume chính','KD chính','Volume cụm (lọc)','Từ khóa (lọc)','Ghi chú'],[35,36,42,17,45,15,13,18,45,61],watch.map(g=>[g.pillar,g.subpillar,g.title,g.state,g.main.keyword,g.main.volume,kdCell(g.main.kd),seo.sum(g.visible),g.visible.map(r=>r.keyword).join('\n'),seo.planArticle(g,full).notes])],
      ['Mở rộng từ khóa',['Từ khóa đề xuất','Pillar','Subpillar','Từ khóa gốc / nguồn','Volume','KD','Ghi chú'],[58,38,36,45,15,13,58],extension.map(i=>[i.keyword,i.pillar,i.subpillar,i.source,null,null,i.note])]
    ];
  }

  function makeWorkbook(project,rows=project.rows,scope='Toàn bộ') {
    const book=sheets(project,rows,scope);
    const files={
      '[Content_Types].xml':decl+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+book.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>',
      '_rels/.rels':decl+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+relNS+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml':decl+'<workbook xmlns="'+sheetNS+'" xmlns:r="'+relNS+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+book.map(([name],i)=>'<sheet name="'+xml(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
      'xl/_rels/workbook.xml.rels':decl+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+book.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+relNS+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(book.length+1)+'" Type="'+relNS+'/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml':styles
    };
    book.forEach((sheet,i)=>files['xl/worksheets/sheet'+(i+1)+'.xml']=worksheet(sheet));
    return zip(files);
  }
  if (typeof module !== 'undefined') module.exports = {makeWorkbook,sheets};
  else root.Workbook = {makeWorkbook,sheets};
})(globalThis);
