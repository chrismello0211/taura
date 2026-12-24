const path=require('path'),A0=path.join(__dirname,'..')+'/';const mem={};global.window=global;global.localStorage={getItem:(k)=>mem[k]??null,setItem:(k,v)=>{mem[k]=String(v)},removeItem:(k)=>{delete mem[k]}};global.document={querySelector:()=>null,querySelectorAll:()=>[],documentElement:{}};for(const f of ['catalogo','dados','base'])require(A0+f+'.js');const A=window.TA;A.carrega();A.S.perfil={nome:'',nasc:1990,sexo:'h',sit:'conta'};
let n=0,f=0;const t=(nome,txt,quer)=>{const r=A.leLaudo(txt).v;for(const k in quer){n++;if(r[k]!==quer[k]){f++;console.log('FALHA',nome,k,'leu',r[k],'queria',quer[k])}}const extra=Object.keys(r).filter((k)=>!(k in quer));if(extra.length){f++;console.log('SOBROU',nome,extra.map((k)=>k+'='+r[k]).join(' '))}};
t('pontos',`HEMATOCRITO.......: 52,6 %        41,0 a 53,0
HEMOGLOBINA.......: 17,4 g/dL     13,5 a 17,5
VCM...............: 88,9 fL       80,0 a 100,0
HCM...............: 29,4 pg       26,0 a 34,0
RDW...............: 13,1 %
LEUCOCITOS........: 7.450 /mm3    4.000 a 11.000
PLAQUETAS.........: 218.000 /mm3  150.000 a 450.000`,{ht:52.6,hb:17.4,plaq:218});
t('nomes longos',`ASPARTATO AMINOTRANSFERASE (AST/TGO) 61 U/L Inferior a 40 U/L
ALANINA AMINOTRANSFERASE (ALT/TGP) 58 U/L Inferior a 41 U/L
GAMA GLUTAMILTRANSFERASE (GGT) 34 U/L 8 a 61 U/L
FOSFATASE ALCALINA 72 U/L 40 a 129 U/L
CREATINOQUINASE (CK) 940 U/L 39 a 308 U/L
BILIRRUBINA TOTAL 0,90 mg/dL
BILIRRUBINA DIRETA 0,20 mg/dL
BILIRRUBINA INDIRETA 0,70 mg/dL`,{tgo:61,tgp:58,ggt:34,fa:72,ck:940,bt:.9});
t('glutamico',`TRANSAMINASE GLUTÂMICO OXALACÉTICA - TGO
Resultado.: 29 U/L
TRANSAMINASE GLUTÂMICO PIRÚVICA - TGP
Resultado.: 31 U/L
GAMA GT
Resultado.: 28 U/L`,{tgo:29,tgp:31,ggt:28});
t('hormonios',`TESTOSTERONA, TOTAL: 812,40 ng/dL
TESTOSTERONA LIVRE CALCULADA: 18,90 ng/dL
17-BETA-ESTRADIOL: 42,1 pg/mL
HORMÔNIO LUTEINIZANTE (LH): 0,10 mUI/mL
HORMÔNIO FOLÍCULO ESTIMULANTE (FSH): 0,12 mUI/mL
PROLACTINA: 9,8 ng/mL
SHBG - GLOBULINA LIGADORA DE HORMÔNIOS SEXUAIS: 14,2 nmol/L
HORMÔNIO TIREOESTIMULANTE (TSH): 1,98 µUI/mL
T4 LIVRE: 1,10 ng/dL
ANTÍGENO PROSTÁTICO ESPECÍFICO TOTAL (PSA): 0,92 ng/mL`,{tt:812.4,tl:18.9,e2:42.1,lh:.1,fsh:.12,prl:9.8,shbg:14.2,tsh:1.98,t4l:1.1,psa:.92});
t('bioquimica',`GLICEMIA DE JEJUM 94 mg/dL 70 a 99
HEMOGLOBINA GLICADA - HBA1C 5,4 %
GLICOSE MÉDIA ESTIMADA 108 mg/dL
UREIA 46 mg/dL
CREATININA 1,31 mg/dL
TAXA DE FILTRAÇÃO GLOMERULAR 72 mL/min
SÓDIO 140 mEq/L
POTÁSSIO 4,4 mEq/L
CISTATINA C 0,88 mg/L
FERRITINA 212,0 ng/mL
PROTEÍNA C REATIVA 1,20 mg/L
COLESTEROL TOTAL 214 mg/dL
HDL-COLESTEROL 27 mg/dL
LDL-COLESTEROL 158 mg/dL
COLESTEROL NÃO-HDL 187 mg/dL
VLDL-COLESTEROL 29 mg/dL
TRIGLICERÍDEOS 141 mg/dL
APOLIPOPROTEÍNA B 118 mg/dL`,{gli:94,a1c:5.4,ure:46,crea:1.31,na:140,k:4.4,cisc:.88,ferr:212,pcr:1.2,ct:214,hdl:27,ldl:158,tg:141,apob:118});
t('faixa antes',`HEMATÓCRITO Valor de referência: 40,0 a 50,0 %
Resultado: 48,1 %`,{ht:48.1});
t('ureia colada','URÉIA: 38 mg/dL Valores de referência: 15 a 45 mg/dL\nCREATININA: 1,02 mg/dL Valores de referência: 0,70 a 1,30 mg/dL',{ure:38,crea:1.02});
console.log(`${n-f} de ${n} leituras certas`);process.exit(f?1:0);
