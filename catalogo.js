/* CATÁLOGO EMBUTMÓVEIS — preços "por" publicados em embutmoveis.com
   Para atualizar um preço, altere só o número na linha do produto.
   Colunas: código | categoria | nome | endereço no site | desenho | altura | profundidade | altura do piso | cores | preços | abre p/ lado
   Preços: S = sem fundo, C = com fundo, número = largura em cm.
           S30:250/280  ->  30 cm sem fundo: 250 no Branco / 280 nas outras cores (3º valor = porta de vidro)
           "?" = preço não publicado no site (entra como "a confirmar")
   Altura do piso: B = sobre a base, T = alinhado no topo dos aéreos, M = nicho sob a báscula, número = cm */
const DATA_PRECOS = '25/12/2026';
const LOJA = 'https://embutmoveis.com/';
const WHATS_REPRESENTANTE = '5521969861723';   // Renan Richa
const NOME_REPRESENTANTE = 'Renan Richa';

const CATEGORIAS = [
  ['inf','Cozinha: inferiores'],['sup','Cozinha: superiores'],['lite','Cozinha Lite'],['ban','Banheiro'],
  ['dor','Dormitório'],['clo','Closet'],['mad','Madeira maciça'],['ace','Acessórios'],['esp','Reservar espaço']
];

const MDF = {'Branco':'#f3f1ec','Preto':'#232224','Rubi':'#8d1a2c','Carvalho':'#d3b48c','Louro Freijó':'#94592f','Ameixa Negra':'#6f5141','Ágata':'#1fb3b5','Concreto':'#a4a9b3','Corten':'#a9622f','Linho':'#c9b9aa'};
const VIDRO = {'Vidro Branco':'#eef3f2','Vidro Preto':'#17181b','Vidro Espelho':'#b9c6cc','Vidro Reflecta Bronze':'#7d6350','Vidro Cinza':'#8b9095','Vidro Azul':'#2458a6','Vidro Amarelo':'#efc21a','Vidro Laranja':'#e8701a'};
const CORES = {
  M:Object.keys(MDF), M8:Object.keys(MDF).filter(c=>c!='Rubi'&&c!='Ágata'), M9:Object.keys(MDF).filter(c=>c!='Carvalho'),
  V:Object.keys(VIDRO), A:[...Object.keys(MDF),...Object.keys(VIDRO)], B:['Branco'], L:['Branco','Preto','Rubi','Ágata'], N:[]
};
/* exceções publicadas no site: código/fundo+largura/cor */
const EXCECOES = {'ACF9A07/C70/Ameixa Negra':500};

const CATALOGO_TXT = `
B4F367E|inf|1 porta giro MDF|1-porta-giro-mdf-4|p1|67|55|B|M|S30:240/300 S40:280/340 S50:310/370 C30:300/360 C40:340/400 C50:370/430|AB
F08263D|inf|2 portas giro MDF|2-portas-giro-mdf-5|p2|67|55|B|M|S60:370/430 S70:410/470 S80:450/510 S90:480/540 C60:430/490 C70:470/530 C80:510/570 C90:540/600
C1B67D0|inf|2 gavetas MDF|2-gavetas-mdf|g2|67|55|B|M|S20:430/440 S30:480/500 S40:530/560 S50:570/610 S60:640/690 S70:690/740 S80:740/790 S90:790/850 C20:490/500 C30:540/560 C40:590/620 C50:630/670 C60:700/750 C70:750/800 C80:800/850 C90:850/910
AB153C8|inf|3 gavetas MDF|3-gavetas-mdf-1|g3|67|55|B|M|S20:480/540 S30:540/600 S40:610/670 S50:670/730 S60:730/790 S70:800/860 S80:860/920 S90:930/990 C20:540/600 C30:600/660 C40:670/730 C50:730/790 C60:790/850 C70:860/920 C80:920/980 C90:990/1050
9A27BBE|inf|Módulo para forno|modulo-para-forno|forno|67|55|B|M|S60:300/350 S70:350/400 C60:360/410 C70:360/460
15AEB80|inf|Porta toalha|porta-toalha|p1|67|55|B|M|S15:450/550 C15:510/610
5B2F960|inf|Cantoneira chanfrada 2 prateleiras MDF|cantoneira-chanfrada-2-prateleiras-mdf|cant2|67|55|B|M|S40:170/330
D628142|inf|Cantoneira chanfrada 2 prateleiras vidro|cantoneira-chanfrada-2-prateleiras-vidro|cant2v|67|55|B|M|S40:400/480
1DA2A6C|inf|Despenseiro 1 porta giro MDF|despenseiro-1-porta-giro-mdf-1|p1|140|55|B|M|S30:470/520 S40:530/590 S50:590/670 C30:530/580 C40:590/650 C50:650/730
E36126A|inf|Despenseiro 2 portas giro MDF|despenseiro-2-portas-giro-mdf-1|p2|140|55|B|M|S60:720/820 S70:780/900 S80:840/970 S90:900/1040 C60:780/880 C70:840/960 C80:900/1030 C90:960/1100
36FCF88|inf|1 porta giro MDF com tábua de passar FGV TN|1-porta-giro-mdf-com-tabua-de-passar-fgv-tn|p1|67|55|B|M|S40:1120/1160 C40:1180/1220
20A6B98|inf|1 porta giro vidro|1-porta-giro-vidro-5|p1|67|55|B|V|S30:600 S40:700 S50:800 C30:675 C40:775 C50:875|AB
EF2DBD3|inf|2 portas giro vidro|2-portas-giro-vidro|p2|67|55|B|V|S60:1050 S70:1150 S80:1250 S90:1350 C60:1125 C70:1225 C80:1325 C90:1425
149737A|inf|2 gavetas vidro|2-gavetas-vidro|g2|67|55|B|V|S20:650 S30:750 S40:850 S50:1000 S60:1100 S70:1200 S80:1300 S90:1400 C20:725 C30:825 C40:925 C50:1075 C60:1175 C70:1275 C80:1375 C90:1475
EF256F8|inf|3 gavetas vidro|3-gavetas-vidro|g3|67|55|B|V|S20:700 S30:850 S40:950 S50:1100 S60:1200 S70:1350 S80:1450 S90:1550 C20:775 C30:925 C40:1025 C50:1175 C60:1275 C70:1425 C80:1525 C90:1625
D448D93|inf|Despenseiro 1 porta giro vidro|despenseiro-1-porta-giro-vidro-1|p1|140|55|B|V|S30:1200 S40:1350 S50:1550 C30:1275 C40:1425 C50:1625
177C97A|inf|Despenseiro 2 portas giro vidro|despenseiro-2-portas-giro-vidro-1|p2|140|55|B|V|S60:2100 S70:2300 S80:2450 S90:2650 C60:2175 C70:2375 C80:2525 C90:2725
533FD99|sup|1 porta giro MDF|1-porta-giro-mdf-3|p1|80|35|T|M|S30:250/280 S40:275/300 S50:350 C30:325/350 C40:350/375 C50:375/425|AB
ACF9A07|sup|2 portas giro MDF|2-portas-giro-mdf-4|p2|80|35|T|M|S60:375/425 S70:425/475 S80:450/500 S90:500/550 C60:450/500 C70:500/550 C80:525/575 C90:575/625
IHQQ4YWX|sup|Báscula MDF|bascula-mdf-02|basc|40|35|T|M8|S60:325/350 S70:350/375 S80:375/400 S90:400/425 C60:385/410 C70:410/435 C80:435/460 C90:460/485
F9BFA6A|sup|Micro-ondas|microondas|micro|40|40|M|M|S60:160/240 S70:190/285 C60:220/300 C70:250/345
748F4FB|sup|Micro-ondas compacto|microondas-compacto|micro|40|35|M|M|S60:100/180 S70:120/200 C60:160/240 C70:180/260
609CDCE|sup|Cantoneira chanfrada 3 prateleiras MDF|cantoneira-chanfrada-3-prateleiras-mdf|cant3|80|35|T|M|S30:150/225
B0C3CF7|sup|Cantoneira chanfrada 3 prateleiras vidro|cantoneira-chanfrada-3-prateleiras-vidro|cant3v|80|35|T|M9|S30:325/400
282F7B3|sup|Despenseiro 1 porta giro MDF|despenseiro-1-porta-giro-mdf|p1|140|35|T|M|S30:370/430 S40:420/480 S50:470/530 C30:430/490 C40:480/540 C50:530/590
69D3CEB|sup|1 porta giro vidro|1-porta-giro-vidro-02|p1|80|35|T|V|S30:650 S40:750 S50:850 C30:710 C40:810 C50:910|AB
F3A6973|sup|2 portas giro vidro|2-portas-giro-vidro-1|p2|80|35|T|V|S60:1150 S70:1250 S80:1350 S90:1450 C60:1225 C70:1325 C80:1425 C90:1525
2202B69|sup|Báscula vidro|bascula-vidro-1|basc|40|35|T|V|S60:550 S70:600 S80:650 S90:700 C60:610 C70:660 C80:710 C90:760
E69E132|sup|Despenseiro 1 porta giro vidro|despenseiro-1-porta-giro-vidro-2|p1|140|35|T|V|S30:1050 S40:1200 S50:1350 C30:1125 C40:1275 C50:1425
71E659E|sup|Despenseiro 2 portas giro vidro|despenseiro-2-portas-giro-vidro-2|p2|140|35|T|V|S60:1900 S70:2125 S80:2200 S90:2400 C60:1975 C70:2125 C80:2275 C90:2475
D2EE7B2|lite|Lite inferior 1 porta giro MDF|inf-1-porta-giro-mdf|p1|67|50|B|B|S30:180 S40:210 S50:230
4E5A753|lite|Lite inferior 2 portas giro MDF|inf-2-portas-giro-mdf|p2|67|50|B|B|S60:280 S70:310 S80:330 S90:360
9424D6C|lite|Lite inferior 2 gavetas MDF|inf-2-gavetas-mdf|g2|67|55|B|L|S40:490/550 S60:580/640 S80:670/730
5A1843E|lite|Lite inferior 3 gavetas MDF|inf-3-gavetas-mdf|g3|67|50|B|L|S30:290/560 S40:330/620 S50:370/680
B27A523|lite|Lite superior 1 porta giro MDF|sup-1-porta-giro-mdf|p1|60|30|T|B|S30:135 S40:150 S50:170
7FACDF8|lite|Lite superior 2 portas giro MDF|sup-2-portas-giro-mdf|p2|60|30|T|B|S60:220 S70:240 S80:260 S90:300
55B5E7A|lite|Lite superior 1 porta vidro incolor|sup-1-porta-vidro|p1i|60|30|T|L|S30:325/385 S40:400/460 S50:475/535
C7AD24E|lite|Lite superior 2 portas vidro incolor|sup-2-portas-giro-vidro|p2i|60|30|T|L|S60:570/630 S70:645/705 S80:720/780 S90:795/855
E0368F1|ban|Banheiro 1 porta giro MDF|1-porta-giro-mdf-2|p1|60|45|25|M|S30:200/260 S40:230/290 S50:260/320 C30:260/320 C40:290/350 C50:320/380|AB
4BFB315|ban|Banheiro 2 portas giro MDF|2-portas-giro-mdf-3|p2|60|45|25|M|S60:350/410 S70:390/450 S80:430/490 S90:470/530 C60:410/470 C70:450/510 C80:490/550 C90:530/590
F136921|ban|Banheiro 2 gavetas MDF|2-gavetas-mdf-1|g2|60|45|25|M|S20:320/380 S30:370/430 S40:410/470 S50:460/520 S60:500/560 S70:550/610 S80:600/660 S90:650/710 C20:380/440 C30:430/490 C40:470/530 C50:520/580 C60:560/620 C70:610/670 C80:660/720 C90:710/770
119E304|ban|Banheiro 3 gavetas MDF|3-gavetas-mdf-2|g3|60|45|25|M|S20:420/480 S30:470/530 S40:520/580 S50:590/650 C20:480/540 C30:530/590 C40:580/640 C50:650/710
F5F3FE6|ban|Banheiro 1 porta giro vidro|1-porta-giro-vidro-3|p1|60|45|25|V|S30:550 S40:650 S50:700 C30:625 C40:725 C50:775|AB
4993750|ban|Banheiro 2 portas giro vidro|2-portas-giro-vidro-2|p2|60|45|25|V|S60:1000 S70:1050 S80:1150 S90:1200 C60:1075 C70:1125 C80:1225 C90:1275
90D9CF8|dor|Armário com 2 cabideiros|armario-com-2-cabideiros|arm:cab2|185|55|0|A|S60:930/1060/2070 S70:1000/1150/2250 S80:1060/1230/2420 S90:1130/1320/2620
8A67D86|dor|Armário com prateleiras|armario-com-prateleiras|arm:prat|185|55|0|A|S60:1000/1120/2130 S70:1090/1240/2340 S80:1170/1340/2540 S90:1260/1450/2740
85F6158|dor|Armário com 4 gavetas + cabideiro|armario-com-4-gavetas-mais-cabideiro|arm:gcab|185|55|0|A|S60:1500/1620/2620 S70:1600/1750/2840 S80:1720/1890/3070 S90:1830/2020/3320
1A2BB77|dor|Armário com 4 gavetas + 6 nichos|armario-com-4-gavetas-mais-6-nichos-1|arm:gnic|185|55|0|A|S60:1680/1810/2820 S70:1790/1940/3050 S80:1910/2080/3270 S90:2020/2210/3500
59B106C|dor|Maleiro com portas MDF h=60cm|maleiro-com-portas-mdf-h=60cm|p2|60|55|185|M|S60:410/450 S70:440/490 S80:470/530
CE64A09|dor|Maleiro com portas MDF h=80cm|maleiro-com-portas-mdf-h=80cm|p2|80|55|185|M|S60:450/500 S70:480/550 S80:520/600 S90:560/640
2CF011D|dor|Maleiro com portas vidro h=60cm|maleiro-com-portas-vidro-h=60cm|p2|60|55|185|V|S60:1100 S70:1200 S80:1250 S90:1350
E56ED50|dor|Maleiro com portas vidro h=80cm|maleiro-com-portas-vidro-h=80cm|p2|80|55|185|V|S60:1350 S70:1450 S80:1600 S90:1700
A9F6846|dor|Kit 2 portas de correr h=244cm|kit-2-portas-de-correr-h=244cm|cor2|244|6|0|N|S120:2600 S140:2880 S160:3150 S180:3440
67235AA|dor|Kit 3 portas de correr h=244cm|kit-3-portas-de-correr-h=244cm|cor3|244|6|0|N|S180:? S210:3270 S240:3540 S270:?
D968F3C|dor|Kit 2 portas de correr h=264cm|kit-2-portas-de-correr-h=264cm|cor2|264|6|0|N|S120:2850 S140:3150 S160:3450 S180:3750
29567CA|dor|Kit 3 portas de correr h=264cm|kit-3-portas-de-correr-h=264cm|cor3|264|6|0|N|S180:? S210:? S240:? S270:?
AD4CBB8|dor|Cama solteiro|cama-solteiro|cama|50|195|0|N|S95:1100
890CDE2|dor|Cama casal|cama-casal|cama|50|195|0|N|S145:1350
1D6A414|dor|Cama queen|cama-queen|cama|50|205|0|N|S165:1800
048C487|dor|Mesa de cabeceira|mesa-de-cabeceira|g2n|50|35|0|N|S50:670
F44E5E9|clo|Closet 2 cabideiros|closet-2-cabideiros|clo:cab2|184|55|0|N|S60:550 S70:590 S80:630 S90:660
E440C83|clo|Closet com prateleiras|closet-com-prateleiras|clo:prat|184|55|0|N|S60:620 S70:680 S80:740 S90:790
01F7BB9|clo|Closet 4 gavetas + cabideiro|closet-4-gavetas-mais-cabideiro-1|clo:gcab|185|55|0|N|S60:1120 S70:1200 S80:1280 S90:1360
CBBD4D3|clo|Closet 4 gavetas + 6 nichos|closet-4-gavetas-mais-6-nichos|clo:gnic|185|55|0|N|S60:1300 S70:1380 S80:1470 S90:1550
BC484D1|clo|Maleiro closet h=60cm|maleiro-closet-h=60cm|clo:vao|60|55|185|N|S60:210 S70:220 S80:240 S90:260
7D5AB36|clo|Maleiro closet h=80cm|maleiro-closet-h=80cm|clo:vao|80|55|185|N|S60:290 S70:310 S80:330 S90:350
9E6385B|mad|Mesa e bancos|mesa-e-bancos|mesa|75|60|0|N|S120:1200
D8D13B1|mad|Mesa com tampo de vidro e bancos|mesa-com-tampo-de-vidro-e-bancos|mesav|75|60|0|N|S120:1500
EC45F5C|ace|Divisor de talheres ABS italiano|divisor-de-talheres-abs-italiano|x|0|0|0|N|S0:300
48325F2|ace|Divisor de talheres inox|divisor-de-talheres-inox|x|0|0|0|N|S0:400
5D64482|ace|Escorredor de louças (60, 80 ou 90 cm)|escorredor-de-loucas|x|0|0|0|N|S0:500
347BD4A|ace|Porta pratos (60, 80 ou 90 cm)|porta-pratos|x|0|0|0|N|S0:200
7F9A7CD|ace|Tábua de passar dobrável de parede FGV TN|tabua-de-passar-dobravel-de-parede-fgv-tn|x|0|0|0|N|S0:540
7A474A1|ace|Gavetão para cama (63 × 30 × 63 cm)|gavetao-para-cama|x|0|0|0|N|S0:390
B854AFB|ace|Cama auxiliar (85 × 20 × 195 cm)|cama-auxiliar|x|0|0|0|N|S0:900
GELADEIRA|esp|Geladeira||esp|180|70|0|N|S60:0 S70:0 S80:0 S90:0
FOGAO|esp|Fogão de piso||esp|87|60|0|N|S50:0 S60:0 S75:0 S90:0
LAVALOUCA|esp|Lava-louças ou máquina de lavar||esp|85|60|0|N|S45:0 S60:0 S70:0
COIFA|esp|Coifa ou depurador||esp|40|50|M|N|S60:0 S75:0 S90:0
LIVRE|esp|Vão livre||esp|85|55|0|N|S20:0 S30:0 S40:0 S60:0 S80:0`;

/* modelos do MÓDULO ESPECIAL: medidas livres, preço sempre "?" (consultar a fábrica) */
const ESPECIAIS_TXT = `
ESP1P|pers|1 porta||p1|67|55|B|A|S50:? C50:?|AB
ESP2P|pers|2 portas||p2|67|55|B|A|S80:? C80:?
ESP2G|pers|2 gavetas||g2|67|55|B|A|S60:? C60:?
ESP3G|pers|3 gavetas||g3|67|55|B|A|S60:? C60:?
ESPBA|pers|Báscula||basc|40|35|T|A|S80:? C80:?
ESPNI|pers|Nicho aberto||micro|40|35|T|M|S60:? C60:?
ESPPR|pers|Aberto com prateleiras||clo:prat|185|55|0|N|S80:?
ESPCA|pers|Aberto com cabideiros||clo:cab2|185|55|0|N|S80:?
ESPGC|pers|Aberto com 4 gavetas e cabideiro||clo:gcab|185|55|0|N|S80:?
ESPOU|pers|Outro (descreva)||cx|67|55|B|A|S60:? C60:?`;

const CAT = (CATALOGO_TXT + ESPECIAIS_TXT).trim().split('\n').map(l=>{
  const [id,cat,nome,slug,t,h,d,y,cores,pr,ab] = l.split('|'), P = {};
  pr.split(' ').forEach(e=>{const [k,v]=e.split(':');P[k]=v.split('/').map(n=>n=='?'?null:+n)});
  const [tipo,sub] = t.split(':'), lugar = {inf:'inferior',sup:'superior'}[cat];
  return {id,cat,slug,nome:!lugar?nome:/^\d/.test(nome)?lugar[0].toUpperCase()+lugar.slice(1)+' '+nome:nome.replace(/^(Despenseiro|Cantoneira chanfrada)/,'$1 '+lugar),t:tipo,sub,h:+h,d:+d,y,cores:CORES[cores],P,ab:!!ab,
    ws:[...new Set(Object.keys(P).map(k=>+k.slice(1)))].sort((a,b)=>a-b), fundo:Object.keys(P).some(k=>k[0]=='C')};
});
const PROD = Object.fromEntries(CAT.map(p=>[p.id,p]));

/* devolve null quando o site não publica o preço */
function preco(p,w,cor,fundo){
  const v = p.P[(fundo&&p.fundo?'C':'S')+w]; if(!v) return null;
  const e = EXCECOES[p.id+'/'+(fundo&&p.fundo?'C':'S')+w+'/'+cor]; if(e!=null) return e;
  const i = !cor||cor=='Branco'||v.length==1 ? 0 : (cor in VIDRO ? Math.min(2,v.length-1) : 1);
  return v[i];
}
