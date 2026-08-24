export interface SampleDataset {
  id: string;
  name: string;
  description: string;
  filename: string;
  csvContent: string;
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'bgst-cd',
    name: 'BGST - Estoque Central de Distribuição (Padrão)',
    description: 'Estoque completo com 30 itens variados, endereçamento (rua/prateleira), lotes e valores unitários.',
    filename: 'estoque_bgst_cd_central.csv',
    csvContent: `CODIGO;DESCRICAO;QUANTIDADE;PRECO_UNITARIO;LOCALIZACAO;CATEGORIA;LOTE;VALIDADE
BGST-1001;Rolamento Blindado 6204-2RS;45;32.50;Rua A - Prat 02;Rolamentos;LOT-2026-A;2028-12-31
BGST-1002;Correia Dentada Industrial HTD 8M;28;68.90;Rua A - Prat 04;Transmissao;LOT-2026-B;2029-06-30
BGST-1003;Sensor Fotoelétrico M18 Difuso;15;145.00;Rua B - Gav 01;Automacao;LOT-2025-C;2030-01-01
BGST-1004;Válvula Solenoide 5/2 Vias 24VDC;12;210.00;Rua B - Gav 03;Pneumatica;LOT-2025-D;2030-01-01
BGST-1005;Graxa Lubrificante de Alta Temp 1kg;60;48.30;Rua C - Prat 01;Quimicos;LOT-2026-E;2027-08-15
BGST-1006;Parafuso Sextavado Aço Inox M10x40;350;2.10;Rua C - Prat 05;Fixadores;LOT-2026-F;2035-01-01
BGST-1007;Porca Autotravante M10 Inox;400;1.40;Rua C - Prat 05;Fixadores;LOT-2026-F;2035-01-01
BGST-1008;Disco de Corte Inox 4.1/2 POL;180;6.80;Rua D - Prat 02;Abrasivos;LOT-2026-G;2027-11-20
BGST-1009;Luva de Proteção Nitrílica Tam G;95;14.20;Rua D - Prat 06;EPI;LOT-2026-H;2029-05-10
BGST-1010;Óculos de Segurança Antirrisco;70;18.90;Rua D - Prat 06;EPI;LOT-2026-H;2029-05-10
BGST-1011;Inversor de Frequência 5CV 380V;6;1850.00;Rua E - Palete 01;Eletrica;LOT-2026-I;2032-12-31
BGST-1012;Contator Tripolar 32A 220V;22;115.00;Rua E - Gav 04;Eletrica;LOT-2026-J;2031-01-01
BGST-1013;Relé Térmico de Sobrecarga 18-25A;14;92.00;Rua E - Gav 05;Eletrica;LOT-2026-J;2031-01-01
BGST-1014;Cilindro Pneumático ISO DNC 50x100;8;340.00;Rua B - Prat 02;Pneumatica;LOT-2026-K;2030-06-01
BGST-1015;Conexão Reta Macho 8mm x 1/4 BSP;250;4.50;Rua B - Gav 08;Pneumatica;LOT-2026-L;2035-01-01
BGST-1016;Tubo Poliuretano Azul 8mm Rolo 100m;10;135.00;Rua B - Prat 07;Pneumatica;LOT-2026-M;2030-01-01
BGST-1017;Chave Fenda Isolada 1000V 6x150mm;30;24.90;Rua F - Gav 01;Ferramentas;LOT-2025-N;2035-01-01
BGST-1018;Alicate Universal Eletricista 8 POL;25;58.00;Rua F - Gav 02;Ferramentas;LOT-2025-N;2035-01-01
BGST-1019;Multímetro Digital Automotivo/Ind;9;280.00;Rua F - Arm 01;Instrumentacao;LOT-2026-O;2032-01-01
BGST-1020;Manta Absorvente de Óleo 40x50cm;120;7.50;Rua C - Prat 08;Ambiental;LOT-2026-P;2029-01-01
BGST-1021;Engraxadeira Manual Alavanca 500g;16;125.00;Rua F - Prat 03;Ferramentas;LOT-2026-Q;2035-01-01
BGST-1022;Abraçadeira Nylon Preta 200x3.6mm;500;0.35;Rua E - Gav 09;Fixadores;LOT-2026-R;2035-01-01
BGST-1023;Terminal Ilhós Tubular 2.5mm2;1200;0.18;Rua E - Gav 10;Eletrica;LOT-2026-S;2035-01-01
BGST-1024;Disjuntor Bipolar Din 20A Curva C;40;38.00;Rua E - Gav 02;Eletrica;LOT-2026-T;2033-01-01
BGST-1025;Cabo Flexível 2.5mm 750V Azul 100m;18;198.00;Rua E - Palete 03;Eletrica;LOT-2026-U;2035-01-01
BGST-1026;Mancal de Ferro Fundido P204;30;45.00;Rua A - Prat 06;Mecanica;LOT-2026-V;2035-01-01
BGST-1027;Retentor de Borracha NBR 25x40x7;85;9.20;Rua A - Gav 07;Vedacao;LOT-2026-W;2029-12-31
BGST-1028;Fita Isolante 3M Imperial 20m;150;8.90;Rua E - Gav 01;Eletrica;LOT-2026-X;2028-10-10
BGST-1029;Desengripante Spray WD-40 300ml;90;26.50;Rua C - Prat 02;Quimicos;LOT-2026-Y;2028-05-30
BGST-1030;Fita Zebrada Demarcação 70mmx200m;45;19.90;Rua D - Prat 01;Sinalizacao;LOT-2026-Z;2030-01-01`,
  },
  {
    id: 'pecas-almoxarifado',
    name: 'Almoxarifado Industrial (Colunas Personalizadas)',
    description: 'Exemplo com cabeçalhos alternativos (COD_ITEM, NOME_PECA, SALDO_ATUAL, CORREDOR, CUSTO_MEDIO).',
    filename: 'inventario_almoxarifado_pecas.csv',
    csvContent: `COD_ITEM,NOME_PECA,SALDO_ATUAL,CUSTO_MEDIO,CORREDOR,PRATELEIRA,FORNECEDOR_PRINCIPAL,STATUS_IMPORTACAO
ALM-001,Filtro de Ar Regulador Pneumatico 1/2,18,165.40,Corredor Norte,Prat 01,Festo Automação,Ativo
ALM-002,Manometro de Pressao 0 a 10 Bar,32,42.00,Corredor Norte,Prat 02,Wika Sensores,Ativo
ALM-003,Acoplamento Flexivel de Alumínio 8x10,50,28.50,Corredor Sul,Gaveteiro 3,SKF Brasil,Ativo
ALM-004,Chave Seletora 3 Posicoes 220V,24,36.00,Corredor Leste,Gaveteiro 1,Schneider Electric,Ativo
ALM-005,Fonte Chaveada 24VDC 5A Metalica,14,140.00,Corredor Leste,Prat 03,MeanWell,Ativo
ALM-006,Sensor Indutivo PNP N/A M12 Sn4mm,40,78.00,Corredor Leste,Gaveteiro 5,Pepperl+Fuchs,Ativo
ALM-007,Pistola de Pintura Gravidade 1.4mm,6,220.00,Corredor Oeste,Armario A,Devilbiss,Ativo
ALM-008,Mola de Compressao Inox 12x45mm,120,4.20,Corredor Sul,Gaveteiro 8,Metalurgica Sao Jose,Ativo
ALM-009,Bico de Ar Soprador com Gatilho,22,35.00,Corredor Oeste,Prat 04,Schulz Compressores,Ativo
ALM-010,Cabo Manga 4x26 AWG Blindado 100m,8,110.00,Corredor Leste,Bobinas 2,Prysmian,Ativo`,
  },
  {
    id: 'varejo-supermercado',
    name: 'Varejo & Distribuição (Com Código de Barras EAN-13)',
    description: 'Ideal para testar leitura óptica com códigos de barras EAN numéricos.',
    filename: 'estoque_varejo_com_ean.csv',
    csvContent: `EAN_BARCODE,PRODUTO,ESTOQUE_SISTEMA,PRECO_VENDA,SETOR,MARCA,PESO_KG
7891000100101,Café Torrado e Moído Tradicional 500g,140,18.90,Alimentos,Pilão,0.50
7891000100102,Açúcar Refinado Especial 1kg,220,4.80,Alimentos,União,1.00
7891000100103,Óleo de Soja Refinado Pet 900ml,180,6.50,Alimentos,Liza,0.90
7891000100104,Arroz Branco Tipo 1 Pacote 5kg,85,28.90,Cereais,Camil,5.00
7891000100105,Feijão Carioca Tipo 1 1kg,110,7.90,Cereais,Kicaldo,1.00
7891000100106,Leite Integral UHT Caixa 1L,300,5.20,Laticínios,Itambé,1.00
7891000100107,Detergente Líquido Neutro 500ml,160,2.60,Limpeza,Ypê,0.50
7891000100108,Sabão em Pó Concentrado 1.6kg,75,22.40,Limpeza,Omo,1.60
7891000100109,Papel Higiênico Folha Dupla 12 Rolos,90,19.90,Higiene,Neve,0.80
7891000100110,Creme Dental Proteção Total 90g,130,4.70,Higiene,Colgate,0.09`,
  }
];
