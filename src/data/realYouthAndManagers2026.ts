import { Club, PositionCode, YouthPlayer } from '../types/game';

export interface RealYouthSeed {
  name: string;
  nickname?: string;
  age: number;
  nationality: string;
  pos: PositionCode;
  foot: 'Direito' | 'Esquerdo' | 'Ambidestro';
  ovr: number;
  stars: number;
  dev: number;
  car: string;
}

// Reais revelações da base (U-17 / U-20) por clube em 2026
export const REAL_YOUTH_PROSPECTS_2026: Record<string, RealYouthSeed[]> = {
  fla: [
    { name: 'Wallace Yan', age: 20, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 68, stars: 5, dev: 78, car: 'Vel/Fin' },
    { name: 'Joshua', age: 18, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 65, stars: 5, dev: 66, car: 'Dri/Pas' },
    { name: 'Iago Teodoro', age: 20, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 66, stars: 4, dev: 72, car: 'Des/Mar' },
    { name: 'João Victor', age: 18, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 64, stars: 4, dev: 62, car: 'Mar/Vel' },
    { name: 'Daniel Sales', age: 19, nationality: 'Brasil', pos: 'LD', foot: 'Direito', ovr: 63, stars: 4, dev: 58, car: 'Cru/Vel' },
    { name: 'Camargo', age: 18, nationality: 'Brasil', pos: 'ATA', foot: 'Esquerdo', ovr: 62, stars: 4, dev: 54, car: 'Dri/Fin' },
  ],
  pal: [
    { name: 'Luighi', age: 20, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 68, stars: 5, dev: 76, car: 'Fin/Vel' },
    { name: 'Thalys', age: 20, nationality: 'Brasil', pos: 'ATA', foot: 'Esquerdo', ovr: 67, stars: 5, dev: 74, car: 'Cab/Fin' },
    { name: 'Figueiredo', age: 20, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 66, stars: 4, dev: 70, car: 'Des/Pas' },
    { name: 'Benedetti', age: 19, nationality: 'Brasil', pos: 'ZAG', foot: 'Esquerdo', ovr: 65, stars: 4, dev: 64, car: 'Mar/Cab' },
    { name: 'Riquelme Fillipi', age: 19, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 64, stars: 4, dev: 60, car: 'Vel/Dri' },
    { name: 'Erick Belé', age: 19, nationality: 'Brasil', pos: 'MEI', foot: 'Esquerdo', ovr: 63, stars: 4, dev: 56, car: 'Pas/Fin' },
  ],
  sao: [
    { name: 'Ryan Francisco', age: 19, nationality: 'Brasil', pos: 'ATA', foot: 'Esquerdo', ovr: 68, stars: 5, dev: 78, car: 'Fin/Cab' },
    { name: 'Lucas Ferreira', age: 20, nationality: 'Brasil', pos: 'PD', foot: 'Esquerdo', ovr: 67, stars: 5, dev: 74, car: 'Vel/Dri' },
    { name: 'Matheus Alves', age: 20, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 66, stars: 5, dev: 72, car: 'Pas/Dri' },
    { name: 'Henrique Carmo', age: 19, nationality: 'Brasil', pos: 'PD', foot: 'Esquerdo', ovr: 65, stars: 4, dev: 66, car: 'Dri/Vel' },
    { name: 'Maik', age: 20, nationality: 'Brasil', pos: 'LD', foot: 'Direito', ovr: 64, stars: 4, dev: 64, car: 'Cru/Res' },
    { name: 'Negrucci', age: 21, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 64, stars: 4, dev: 68, car: 'Des/Mar' },
  ],
  cor: [
    { name: 'Gui Negão', age: 19, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 66, stars: 5, dev: 70, car: 'Fin/Vel' },
    { name: 'Dieguinho', age: 18, nationality: 'Brasil', pos: 'MEI', foot: 'Esquerdo', ovr: 64, stars: 4, dev: 60, car: 'Dri/Pas' },
    { name: 'João Pedro Tchoca', age: 22, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 67, stars: 4, dev: 76, car: 'Mar/Cab' },
    { name: 'Denner', age: 18, nationality: 'Brasil', pos: 'LE', foot: 'Esquerdo', ovr: 64, stars: 5, dev: 64, car: 'Cru/Vel' },
    { name: 'Bahia', age: 20, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 64, stars: 4, dev: 66, car: 'Des/Pas' },
  ],
  san: [
    { name: 'Luca Meirelles', age: 19, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 67, stars: 5, dev: 74, car: 'Fin/Cab' },
    { name: 'Gabriel Bontempo', age: 21, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 68, stars: 5, dev: 78, car: 'Pas/Dri' },
    { name: 'JP Chermont', age: 20, nationality: 'Brasil', pos: 'LD', foot: 'Direito', ovr: 67, stars: 5, dev: 76, car: 'Cru/Vel' },
    { name: 'Souza', age: 20, nationality: 'Brasil', pos: 'LE', foot: 'Esquerdo', ovr: 66, stars: 4, dev: 72, car: 'Vel/Cru' },
    { name: 'Mateus Xavier', age: 19, nationality: 'Brasil', pos: 'PE', foot: 'Esquerdo', ovr: 64, stars: 4, dev: 64, car: 'Dri/Vel' },
  ],
  bot: [
    { name: 'Kauan Lindes', age: 22, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 65, stars: 4, dev: 70, car: 'Pas/Dri' },
    { name: 'Yarlen', age: 20, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 65, stars: 4, dev: 70, car: 'Vel/Dri' },
    { name: 'Kauã Branco', age: 19, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 63, stars: 4, dev: 62, car: 'Mar/Des' },
    { name: 'Rafael Lobato', age: 20, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 64, stars: 4, dev: 66, car: 'Fin/Vel' },
    { name: 'Kayke', age: 19, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 63, stars: 4, dev: 60, car: 'Fin/Res' },
  ],
  flu: [
    { name: 'Riquelme Felipe', age: 19, nationality: 'Brasil', pos: 'PD', foot: 'Esquerdo', ovr: 67, stars: 5, dev: 76, car: 'Dri/Pas' },
    { name: 'Isaque', age: 19, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 66, stars: 5, dev: 72, car: 'Pas/Fin' },
    { name: 'Wallace Davi', age: 19, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 64, stars: 4, dev: 66, car: 'Des/Pas' },
    { name: 'Julio Fidelis', age: 19, nationality: 'Brasil', pos: 'LD', foot: 'Direito', ovr: 63, stars: 4, dev: 62, car: 'Cru/Vel' },
    { name: 'Wesley Natã', age: 18, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 62, stars: 4, dev: 56, car: 'Vel/Dri' },
  ],
  vas: [
    { name: 'Rayan', age: 20, nationality: 'Brasil', pos: 'PD', foot: 'Esquerdo', ovr: 70, stars: 5, dev: 84, car: 'Fin/Vel' },
    { name: 'GB', nickname: 'Gabriel Souza', age: 21, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 66, stars: 4, dev: 74, car: 'Cab/Fin' },
    { name: 'Lyncon', age: 20, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 65, stars: 4, dev: 70, car: 'Mar/Des' },
    { name: 'Lukas Zuccarello', age: 19, nationality: 'Brasil', pos: 'MEI', foot: 'Esquerdo', ovr: 64, stars: 4, dev: 64, car: 'Pas/Dri' },
    { name: 'Bruno Lopes', age: 18, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 62, stars: 4, dev: 56, car: 'Vel/Dri' },
  ],
  cam: [
    { name: 'Alisson Santana', age: 20, nationality: 'Brasil', pos: 'PD', foot: 'Esquerdo', ovr: 68, stars: 5, dev: 78, car: 'Dri/Vel' },
    { name: 'Gabriel Veneno', age: 17, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 63, stars: 5, dev: 62, car: 'Dri/Vel' },
    { name: 'Rômulo', age: 22, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 65, stars: 4, dev: 70, car: 'Des/Mar' },
    { name: 'Índio', age: 18, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 62, stars: 4, dev: 58, car: 'Des/Pas' },
    { name: 'Pedro Cobra', age: 19, nationality: 'Brasil', pos: 'GOL', foot: 'Direito', ovr: 61, stars: 4, dev: 54, car: 'SGo/DPe' },
  ],
  cru: [
    { name: 'Kauã Prates', age: 18, nationality: 'Brasil', pos: 'LE', foot: 'Esquerdo', ovr: 65, stars: 5, dev: 68, car: 'Cru/Vel' },
    { name: 'Janderson', age: 19, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 64, stars: 4, dev: 64, car: 'Mar/Des' },
    { name: 'Murilo Rhikman', age: 19, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 63, stars: 4, dev: 60, car: 'Pas/Des' },
    { name: 'Kaique Kenji', age: 20, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 65, stars: 4, dev: 70, car: 'Dri/Vel' },
    { name: 'Otávio Costa', age: 20, nationality: 'Brasil', pos: 'GOL', foot: 'Direito', ovr: 64, stars: 4, dev: 68, car: 'SGo/DPe' },
  ],
  gre: [
    { name: 'Gabriel Mec', age: 18, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 66, stars: 5, dev: 70, car: 'Dri/Pas' },
    { name: 'Alysson Edward', age: 19, nationality: 'Brasil', pos: 'PD', foot: 'Esquerdo', ovr: 65, stars: 5, dev: 68, car: 'Vel/Dri' },
    { name: 'Tiago', age: 18, nationality: 'Brasil', pos: 'MEI', foot: 'Esquerdo', ovr: 63, stars: 4, dev: 60, car: 'Pas/Fin' },
    { name: 'Viery', age: 21, nationality: 'Brasil', pos: 'ZAG', foot: 'Esquerdo', ovr: 65, stars: 4, dev: 70, car: 'Mar/Pas' },
    { name: 'Igor Serrote', age: 21, nationality: 'Brasil', pos: 'LD', foot: 'Direito', ovr: 65, stars: 4, dev: 72, car: 'Cru/Des' },
  ],
  int: [
    { name: 'Gabriel Carvalho', age: 19, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 69, stars: 5, dev: 82, car: 'Pas/Dri' },
    { name: 'Gustavo Prado', age: 21, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 67, stars: 5, dev: 76, car: 'Dri/Pas' },
    { name: 'Ricardo Mathias', age: 20, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 66, stars: 4, dev: 72, car: 'Cab/Fin' },
    { name: 'Victor Gabriel', age: 22, nationality: 'Brasil', pos: 'ZAG', foot: 'Esquerdo', ovr: 66, stars: 4, dev: 74, car: 'Mar/Des' },
    { name: 'Raykkonen', age: 18, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 62, stars: 4, dev: 58, car: 'Fin/Vel' },
  ],
  bah: [
    { name: 'Dell', age: 18, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 65, stars: 5, dev: 68, car: 'Fin/Vel' },
    { name: 'Ruan Pablo', age: 18, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 64, stars: 5, dev: 66, car: 'Vel/Dri' },
    { name: 'Kauã Davi', age: 21, nationality: 'Brasil', pos: 'LD', foot: 'Direito', ovr: 64, stars: 4, dev: 68, car: 'Cru/Mar' },
    { name: 'Fredi', age: 19, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 63, stars: 4, dev: 62, car: 'Des/Cab' },
    { name: 'Jota', age: 21, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 64, stars: 4, dev: 68, car: 'Pas/Des' },
  ],
  cap: [
    { name: 'Dudu Kogitzki', age: 20, nationality: 'Brasil', pos: 'MEI', foot: 'Esquerdo', ovr: 65, stars: 5, dev: 72, car: 'Pas/Dri' },
    { name: 'Arthur Dias', age: 19, nationality: 'Brasil', pos: 'ZAG', foot: 'Esquerdo', ovr: 64, stars: 4, dev: 66, car: 'Mar/Cab' },
    { name: 'Chiqueti', age: 20, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 64, stars: 4, dev: 68, car: 'Vel/Dri' },
    { name: 'Mycael', age: 22, nationality: 'Brasil', pos: 'GOL', foot: 'Direito', ovr: 67, stars: 5, dev: 80, car: 'SGo/DPe' },
    { name: 'Emersonn', age: 21, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 64, stars: 4, dev: 68, car: 'Fin/Vel' },
  ],
  for: [
    { name: 'Kervin Andrade', age: 21, nationality: 'Venezuela', pos: 'MEI', foot: 'Direito', ovr: 68, stars: 5, dev: 78, car: 'Dri/Pas' },
    { name: 'Lucca Prior', age: 22, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 64, stars: 4, dev: 72, car: 'Pas/Res' },
    { name: 'Gustavo Mancha', age: 21, nationality: 'Brasil', pos: 'ZAG', foot: 'Esquerdo', ovr: 64, stars: 4, dev: 70, car: 'Mar/Des' },
    { name: 'Kauã Rocha', age: 19, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 62, stars: 4, dev: 60, car: 'Fin/Vel' },
    { name: 'Bruninho', age: 19, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 61, stars: 4, dev: 58, car: 'Des/Mar' },
  ],
  cea: [
    { name: 'João Victor', age: 21, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 63, stars: 4, dev: 66, car: 'Vel/Dri' },
    { name: 'Caio Rafael', age: 21, nationality: 'Brasil', pos: 'MEI', foot: 'Direito', ovr: 63, stars: 4, dev: 68, car: 'Pas/Dri' },
    { name: 'Gabriel Lacerda', age: 20, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 62, stars: 4, dev: 62, car: 'Des/Cab' },
    { name: 'Guilherme Luiz', age: 19, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 61, stars: 4, dev: 58, car: 'Fin/Vel' },
  ],
  spo: [
    { name: 'Zé Lucas', age: 18, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 66, stars: 5, dev: 74, car: 'Des/Pas' },
    { name: 'Marcelo Ajul', age: 22, nationality: 'Brasil', pos: 'ZAG', foot: 'Direito', ovr: 63, stars: 4, dev: 68, car: 'Mar/Des' },
    { name: 'Micael', age: 19, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 61, stars: 4, dev: 60, car: 'Fin/Vel' },
    { name: 'Dedé', age: 19, nationality: 'Brasil', pos: 'MEI', foot: 'Esquerdo', ovr: 61, stars: 4, dev: 58, car: 'Pas/Dri' },
  ],
  vit: [
    { name: 'Fábio Soares', age: 20, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 63, stars: 4, dev: 66, car: 'Fin/Vel' },
    { name: 'Edenilson', age: 20, nationality: 'Brasil', pos: 'VOL', foot: 'Direito', ovr: 62, stars: 4, dev: 64, car: 'Des/Mar' },
    { name: 'Paulo Roberto', age: 19, nationality: 'Brasil', pos: 'LD', foot: 'Direito', ovr: 61, stars: 4, dev: 60, car: 'Cru/Vel' },
  ],
  rbb: [
    { name: 'Vinicinho', age: 21, nationality: 'Brasil', pos: 'PE', foot: 'Direito', ovr: 66, stars: 4, dev: 74, car: 'Vel/Dri' },
    { name: 'Athyrson', age: 19, nationality: 'Brasil', pos: 'ATA', foot: 'Direito', ovr: 63, stars: 4, dev: 62, car: 'Fin/Vel' },
    { name: 'Gustavo Neves', age: 21, nationality: 'Brasil', pos: 'MC', foot: 'Direito', ovr: 64, stars: 4, dev: 68, car: 'Pas/Res' },
  ],
  // EUROPA & CONMEBOL TOP CLUBES
  rma: [
    { name: 'Joan Martínez', age: 19, nationality: 'Espanha', pos: 'ZAG', foot: 'Direito', ovr: 70, stars: 5, dev: 78, car: 'Mar/Cab' },
    { name: 'Chema Andrés', age: 21, nationality: 'Espanha', pos: 'VOL', foot: 'Direito', ovr: 69, stars: 4, dev: 76, car: 'Pas/Des' },
    { name: 'Gonzalo García', age: 22, nationality: 'Espanha', pos: 'ATA', foot: 'Direito', ovr: 71, stars: 4, dev: 82, car: 'Fin/Vel' },
    { name: 'Jesús Fortea', age: 19, nationality: 'Espanha', pos: 'LD', foot: 'Direito', ovr: 68, stars: 5, dev: 74, car: 'Cru/Vel' },
    { name: 'Daniel Yáñez', age: 19, nationality: 'Espanha', pos: 'PD', foot: 'Esquerdo', ovr: 67, stars: 4, dev: 70, car: 'Dri/Fin' },
  ],
  bar: [
    { name: 'Toni Fernández', age: 18, nationality: 'Espanha', pos: 'MEI', foot: 'Esquerdo', ovr: 69, stars: 5, dev: 76, car: 'Dri/Pas' },
    { name: 'Guille Fernández', age: 18, nationality: 'Espanha', pos: 'MC', foot: 'Direito', ovr: 68, stars: 5, dev: 74, car: 'Pas/Res' },
    { name: 'Dro Fernández', age: 18, nationality: 'Espanha', pos: 'MEI', foot: 'Direito', ovr: 67, stars: 5, dev: 72, car: 'Dri/Pas' },
    { name: 'Quim Junyent', age: 19, nationality: 'Espanha', pos: 'MC', foot: 'Direito', ovr: 66, stars: 4, dev: 70, car: 'Pas/Vis' },
    { name: 'Jofre Torrents', age: 19, nationality: 'Espanha', pos: 'LE', foot: 'Esquerdo', ovr: 67, stars: 4, dev: 72, car: 'Cru/Vel' },
  ],
  mci: [
    { name: 'Divine Mukasa', age: 19, nationality: 'Inglaterra', pos: 'MEI', foot: 'Esquerdo', ovr: 68, stars: 5, dev: 74, car: 'Pas/Dri' },
    { name: 'Jahmai Simpson-Pusey', age: 20, nationality: 'Inglaterra', pos: 'ZAG', foot: 'Direito', ovr: 69, stars: 4, dev: 76, car: 'Des/Pas' },
    { name: 'Stephen Mfuni', age: 18, nationality: 'Inglaterra', pos: 'ZAG', foot: 'Esquerdo', ovr: 66, stars: 5, dev: 70, car: 'Mar/Vel' },
    { name: 'Reigan Heskey', age: 18, nationality: 'Inglaterra', pos: 'PE', foot: 'Direito', ovr: 65, stars: 4, dev: 66, car: 'Vel/Fin' },
  ],
  ars: [
    { name: 'Max Dowman', age: 16, nationality: 'Inglaterra', pos: 'MEI', foot: 'Esquerdo', ovr: 67, stars: 5, dev: 72, car: 'Dri/Pas' },
    { name: 'Myles Lewis-Skelly', age: 20, nationality: 'Inglaterra', pos: 'LE', foot: 'Esquerdo', ovr: 74, stars: 5, dev: 86, car: 'Des/Pas' },
    { name: 'Ethan Nwaneri', age: 19, nationality: 'Inglaterra', pos: 'MEI', foot: 'Esquerdo', ovr: 74, stars: 5, dev: 85, car: 'Dri/Fin' },
    { name: 'Jack Porter', age: 18, nationality: 'Inglaterra', pos: 'GOL', foot: 'Direito', ovr: 64, stars: 4, dev: 66, car: 'SGo/DPe' },
  ],
  liv: [
    { name: 'Rio Ngumoha', age: 18, nationality: 'Inglaterra', pos: 'PE', foot: 'Direito', ovr: 68, stars: 5, dev: 74, car: 'Dri/Vel' },
    { name: 'Trey Nyoni', age: 19, nationality: 'Inglaterra', pos: 'MC', foot: 'Direito', ovr: 68, stars: 5, dev: 76, car: 'Pas/Res' },
    { name: 'Amara Nallo', age: 19, nationality: 'Inglaterra', pos: 'ZAG', foot: 'Esquerdo', ovr: 65, stars: 4, dev: 68, car: 'Mar/Des' },
    { name: 'Jayden Danns', age: 20, nationality: 'Inglaterra', pos: 'ATA', foot: 'Direito', ovr: 68, stars: 4, dev: 76, car: 'Fin/Cab' },
  ],
  che: [
    { name: 'Josh Acheampong', age: 20, nationality: 'Inglaterra', pos: 'LD', foot: 'Direito', ovr: 70, stars: 5, dev: 80, car: 'Vel/Des' },
    { name: 'Tyrique George', age: 20, nationality: 'Inglaterra', pos: 'PE', foot: 'Direito', ovr: 69, stars: 5, dev: 78, car: 'Dri/Vel' },
    { name: 'Shim Mheuka', age: 18, nationality: 'Inglaterra', pos: 'ATA', foot: 'Direito', ovr: 66, stars: 5, dev: 70, car: 'Fin/Vel' },
    { name: 'Reggie Walsh', age: 17, nationality: 'Inglaterra', pos: 'MC', foot: 'Direito', ovr: 64, stars: 4, dev: 64, car: 'Pas/Dri' },
  ],
  mun: [
    { name: 'Chido Obi-Martin', age: 18, nationality: 'Dinamarca', pos: 'ATA', foot: 'Direito', ovr: 69, stars: 5, dev: 76, car: 'Fin/Cab' },
    { name: 'Harry Amass', age: 19, nationality: 'Inglaterra', pos: 'LE', foot: 'Esquerdo', ovr: 67, stars: 5, dev: 74, car: 'Cru/Vel' },
    { name: 'Sekou Koné', age: 20, nationality: 'Mali', pos: 'VOL', foot: 'Direito', ovr: 67, stars: 4, dev: 72, car: 'Des/Res' },
    { name: 'Bendito Mantato', age: 18, nationality: 'Inglaterra', pos: 'PD', foot: 'Esquerdo', ovr: 65, stars: 4, dev: 66, car: 'Vel/Dri' },
  ],
  bay: [
    { name: 'Lennart Karl', age: 18, nationality: 'Alemanha', pos: 'MEI', foot: 'Esquerdo', ovr: 68, stars: 5, dev: 76, car: 'Fin/Dri' },
    { name: 'Jonah Kusi-Asare', age: 19, nationality: 'Suécia', pos: 'ATA', foot: 'Direito', ovr: 67, stars: 5, dev: 74, car: 'Cab/Fin' },
    { name: 'Wisdom Mike', age: 18, nationality: 'Alemanha', pos: 'PE', foot: 'Direito', ovr: 65, stars: 4, dev: 66, car: 'Vel/Dri' },
  ],
  psg: [
    { name: 'Ibrahim Mbaye', age: 18, nationality: 'França', pos: 'PD', foot: 'Direito', ovr: 68, stars: 5, dev: 76, car: 'Vel/Dri' },
    { name: 'Senny Mayulu', age: 20, nationality: 'França', pos: 'MC', foot: 'Direito', ovr: 72, stars: 5, dev: 82, car: 'Pas/Dri' },
    { name: 'Axel Tape', age: 19, nationality: 'França', pos: 'ZAG', foot: 'Direito', ovr: 66, stars: 4, dev: 72, car: 'Des/Pas' },
  ],
  riv: [
    { name: 'Ian Subiabre', age: 19, nationality: 'Argentina', pos: 'PD', foot: 'Esquerdo', ovr: 68, stars: 5, dev: 76, car: 'Dri/Vel' },
    { name: 'Santiago Lencina', age: 20, nationality: 'Argentina', pos: 'MEI', foot: 'Esquerdo', ovr: 66, stars: 4, dev: 72, car: 'Pas/Dri' },
    { name: 'Agustín Ruberto', age: 20, nationality: 'Argentina', pos: 'ATA', foot: 'Direito', ovr: 68, stars: 5, dev: 76, car: 'Fin/Cab' },
    { name: 'Bautista Dadín', age: 19, nationality: 'Argentina', pos: 'ATA', foot: 'Direito', ovr: 64, stars: 4, dev: 66, car: 'Fin/Vel' },
  ],
  boc: [
    { name: 'Milton Delgado', age: 21, nationality: 'Argentina', pos: 'VOL', foot: 'Direito', ovr: 70, stars: 5, dev: 82, car: 'Des/Pas' },
    { name: 'Camilo Rey Domenech', age: 20, nationality: 'Argentina', pos: 'VOL', foot: 'Direito', ovr: 67, stars: 5, dev: 76, car: 'Pas/Mar' },
    { name: 'Iker Zufiaurre', age: 20, nationality: 'Argentina', pos: 'ATA', foot: 'Direito', ovr: 65, stars: 4, dev: 70, car: 'Vel/Fin' },
    { name: 'Dylan Gorosito', age: 20, nationality: 'Argentina', pos: 'LD', foot: 'Direito', ovr: 65, stars: 4, dev: 70, car: 'Cru/Vel' },
  ],
  ben: [
    { name: 'João Rego', age: 21, nationality: 'Portugal', pos: 'MEI', foot: 'Direito', ovr: 68, stars: 5, dev: 76, car: 'Pas/Dri' },
    { name: 'Diogo Prioste', age: 22, nationality: 'Portugal', pos: 'MC', foot: 'Direito', ovr: 67, stars: 4, dev: 74, car: 'Pas/Res' },
    { name: 'José Neto', age: 18, nationality: 'Portugal', pos: 'LE', foot: 'Esquerdo', ovr: 64, stars: 5, dev: 66, car: 'Cru/Vel' },
  ],
  scp: [
    { name: 'Geovany Quenda', age: 19, nationality: 'Portugal', pos: 'PD', foot: 'Esquerdo', ovr: 76, stars: 5, dev: 88, car: 'Dri/Vel' },
    { name: 'João Simões', age: 19, nationality: 'Portugal', pos: 'MC', foot: 'Direito', ovr: 70, stars: 5, dev: 78, car: 'Pas/Des' },
    { name: 'Eduardo Felicíssimo', age: 19, nationality: 'Portugal', pos: 'VOL', foot: 'Direito', ovr: 67, stars: 4, dev: 72, car: 'Des/Pas' },
  ],
  fcp: [
    { name: 'Rodrigo Mora', age: 19, nationality: 'Portugal', pos: 'MEI', foot: 'Direito', ovr: 76, stars: 5, dev: 88, car: 'Dri/Fin' },
    { name: 'Martim Fernandes', age: 20, nationality: 'Portugal', pos: 'LD', foot: 'Direito', ovr: 74, stars: 5, dev: 84, car: 'Cru/Vel' },
    { name: 'André Oliveira', age: 20, nationality: 'Portugal', pos: 'MC', foot: 'Direito', ovr: 66, stars: 4, dev: 72, car: 'Pas/Res' },
  ],
};

export interface RealManagerEntry {
  name: string;
  nationality: string;
  rep: number;
  titles: number;
}

// Técnicos reais dos clubes atualizados para 2027
export const REAL_MANAGERS_BY_CLUB_2026: Record<string, RealManagerEntry> = {
  // Brasil Série A 2027
  fla: { name: 'Filipe Luís', nationality: 'Brasil', rep: 88, titles: 5 },
  pal: { name: 'Abel Ferreira', nationality: 'Portugal', rep: 90, titles: 10 },
  bot: { name: 'Martín Anselmi', nationality: 'Argentina', rep: 82, titles: 4 },
  cam: { name: 'Cuca', nationality: 'Brasil', rep: 81, titles: 7 },
  sao: { name: 'Luis Zubeldía', nationality: 'Argentina', rep: 81, titles: 3 },
  cor: { name: 'Dorival Júnior', nationality: 'Brasil', rep: 84, titles: 6 },
  cru: { name: 'Leonardo Jardim', nationality: 'Portugal', rep: 85, titles: 6 },
  bah: { name: 'Rogério Ceni', nationality: 'Brasil', rep: 80, titles: 5 },
  flu: { name: 'Renato Portaluppi', nationality: 'Brasil', rep: 82, titles: 9 },
  gre: { name: 'Gustavo Quinteros', nationality: 'Argentina', rep: 79, titles: 6 },
  int: { name: 'Roger Machado', nationality: 'Brasil', rep: 81, titles: 4 },
  san: { name: 'Juan Pablo Vojvoda', nationality: 'Argentina', rep: 83, titles: 5 },
  vas: { name: 'Fernando Diniz', nationality: 'Brasil', rep: 81, titles: 4 },
  cap: { name: 'Odair Hellmann', nationality: 'Brasil', rep: 76, titles: 1 },
  cfc: { name: 'Mozart Santos', nationality: 'Brasil', rep: 74, titles: 2 },
  rbb: { name: 'Fernando Seabra', nationality: 'Brasil', rep: 75, titles: 1 },
  mir: { name: 'Rafael Guanaes', nationality: 'Brasil', rep: 74, titles: 1 },
  vit: { name: 'Thiago Carpini', nationality: 'Brasil', rep: 75, titles: 2 },
  cha: { name: 'Gilmar Dal Pozzo', nationality: 'Brasil', rep: 72, titles: 2 },
  rem: { name: 'Rodrigo Santana', nationality: 'Brasil', rep: 71, titles: 1 },

  // Brasil Série B 2027
  for: { name: 'Renato Paiva', nationality: 'Portugal', rep: 78, titles: 3 },
  cea: { name: 'Léo Condé', nationality: 'Brasil', rep: 74, titles: 3 },
  spo: { name: 'Pepa', nationality: 'Portugal', rep: 74, titles: 1 },
  juv: { name: 'Fábio Matias', nationality: 'Brasil', rep: 72, titles: 1 },
  ame: { name: 'William Batista', nationality: 'Brasil', rep: 71, titles: 1 },
  cui: { name: 'Guto Ferreira', nationality: 'Brasil', rep: 73, titles: 4 },
  goi: { name: 'Jair Ventura', nationality: 'Brasil', rep: 73, titles: 1 },
  acg: { name: 'Rafael Lacerda', nationality: 'Brasil', rep: 71, titles: 1 },
  cri: { name: 'Zé Ricardo', nationality: 'Brasil', rep: 72, titles: 2 },
  nov: { name: 'Eduardo Baptista', nationality: 'Brasil', rep: 73, titles: 2 },
  vil: { name: 'Luizinho Lopes', nationality: 'Brasil', rep: 70, titles: 1 },
  crb: { name: 'Umberto Louzer', nationality: 'Brasil', rep: 71, titles: 2 },
  ava: { name: 'Enderson Moreira', nationality: 'Brasil', rep: 72, titles: 3 },
  ope: { name: 'Bruno Pivetti', nationality: 'Brasil', rep: 69, titles: 1 },
  bsp: { name: 'Márcio Zanardi', nationality: 'Brasil', rep: 70, titles: 1 },
  pon: { name: 'Alberto Valentim', nationality: 'Brasil', rep: 71, titles: 2 },
  nau: { name: 'Marquinhos Santos', nationality: 'Brasil', rep: 70, titles: 2 },
  lon: { name: 'Claudinei Oliveira', nationality: 'Brasil', rep: 70, titles: 1 },
  sbe: { name: 'Ricardo Catalá', nationality: 'Brasil', rep: 70, titles: 1 },

  // CONMEBOL
  riv: { name: 'Marcelo Gallardo', nationality: 'Argentina', rep: 89, titles: 14 },
  boc: { name: 'Fernando Gago', nationality: 'Argentina', rep: 80, titles: 2 },
  rac_arg: { name: 'Gustavo Costas', nationality: 'Argentina', rep: 82, titles: 6 },
  ind_arg: { name: 'Julio Vaccari', nationality: 'Argentina', rep: 77, titles: 1 },
  slo_arg: { name: 'Miguel Ángel Russo', nationality: 'Argentina', rep: 79, titles: 8 },
  est_arg: { name: 'Eduardo Domínguez', nationality: 'Argentina', rep: 80, titles: 3 },
  vel_arg: { name: 'Guillermo Barros Schelotto', nationality: 'Argentina', rep: 78, titles: 5 },
  tal_arg: { name: 'Alexander Medina', nationality: 'Uruguai', rep: 77, titles: 1 },
  lan_arg: { name: 'Mauricio Pellegrino', nationality: 'Argentina', rep: 77, titles: 1 },
  ros_arg: { name: 'Ariel Holan', nationality: 'Argentina', rep: 78, titles: 3 },
  nob_arg: { name: 'Cristian Fabbiani', nationality: 'Argentina', rep: 73, titles: 0 },
  arg_jrs: { name: 'Nicolás Diez', nationality: 'Argentina', rep: 74, titles: 0 },
  hur_arg: { name: 'Frank Kudelka', nationality: 'Argentina', rep: 75, titles: 1 },
  pen_uru: { name: 'Diego Aguirre', nationality: 'Uruguai', rep: 80, titles: 6 },
  nac_uru: { name: 'Martín Lasarte', nationality: 'Uruguai', rep: 78, titles: 5 },
  def_uru: { name: 'Álvaro Navarro', nationality: 'Uruguai', rep: 72, titles: 1 },
  liv_uru: { name: 'Joaquín Papa', nationality: 'Uruguai', rep: 72, titles: 1 },
  atn_col: { name: 'Javier Gandolfi', nationality: 'Argentina', rep: 78, titles: 2 },
  mil_col: { name: 'David González', nationality: 'Colômbia', rep: 76, titles: 1 },
  ame_col: { name: 'Jorge da Silva', nationality: 'Uruguai', rep: 76, titles: 4 },
  jun_col: { name: 'César Farías', nationality: 'Venezuela', rep: 76, titles: 3 },
  sfe_col: { name: 'Pablo Peirano', nationality: 'Uruguai', rep: 75, titles: 1 },
  dim_col: { name: 'Alejandro Restrepo', nationality: 'Colômbia', rep: 76, titles: 2 },
  col_chi: { name: 'Jorge Almirón', nationality: 'Argentina', rep: 79, titles: 5 },
  uch_chi: { name: 'Gustavo Álvarez', nationality: 'Argentina', rep: 77, titles: 2 },
  uca_chi: { name: 'Tiago Nunes', nationality: 'Brasil', rep: 76, titles: 4 },
  idv_ecu: { name: 'Javier Rabanal', nationality: 'Espanha', rep: 77, titles: 1 },
  ldu_ecu: { name: 'Pablo Sánchez', nationality: 'Argentina', rep: 77, titles: 2 },
  bsc_ecu: { name: 'Segundo Castillo', nationality: 'Equador', rep: 75, titles: 1 },
  oli_par: { name: 'Martín Palermo', nationality: 'Argentina', rep: 77, titles: 2 },
  cer_par: { name: 'Diego Martínez', nationality: 'Argentina', rep: 76, titles: 1 },
  lib_par: { name: 'Sergio Aquino', nationality: 'Paraguai', rep: 75, titles: 2 },
  uni_per: { name: 'Fabián Bustos', nationality: 'Argentina', rep: 76, titles: 4 },
  cri_per: { name: 'Guillermo Farré', nationality: 'Argentina', rep: 74, titles: 1 },
  ali_per: { name: 'Néstor Gorosito', nationality: 'Argentina', rep: 75, titles: 3 },
  bol_bol: { name: 'Flavio Robatto', nationality: 'Argentina', rep: 75, titles: 2 },
  str_bol: { name: 'Carlos Bustos', nationality: 'Argentina', rep: 73, titles: 2 },
  tac_ven: { name: 'Edgar Pérez Greco', nationality: 'Venezuela', rep: 72, titles: 2 },

  // Europa Top 6 + Outros Europa 2027
  rma: { name: 'Carlo Ancelotti', nationality: 'Itália', rep: 96, titles: 29 },
  bar: { name: 'Hansi Flick', nationality: 'Alemanha', rep: 92, titles: 12 },
  atm: { name: 'Diego Simeone', nationality: 'Argentina', rep: 91, titles: 10 },
  ath_esp: { name: 'Ernesto Valverde', nationality: 'Espanha', rep: 85, titles: 6 },
  vil_esp: { name: 'Marcelino García Toral', nationality: 'Espanha', rep: 83, titles: 2 },
  bet_esp: { name: 'Manuel Pellegrini', nationality: 'Chile', rep: 84, titles: 8 },
  rso_esp: { name: 'Imanol Alguacil', nationality: 'Espanha', rep: 82, titles: 1 },
  gir_esp: { name: 'Míchel Sánchez', nationality: 'Espanha', rep: 81, titles: 1 },
  sev_esp: { name: 'García Pimienta', nationality: 'Espanha', rep: 78, titles: 0 },
  cel_esp: { name: 'Claudio Giráldez', nationality: 'Espanha', rep: 78, titles: 0 },
  osa_esp: { name: 'Vicente Moreno', nationality: 'Espanha', rep: 77, titles: 1 },
  val_esp: { name: 'Carlos Corberán', nationality: 'Espanha', rep: 78, titles: 0 },
  mci: { name: 'Pep Guardiola', nationality: 'Espanha', rep: 97, titles: 39 },
  liv: { name: 'Arne Slot', nationality: 'Holanda', rep: 91, titles: 5 },
  ars: { name: 'Mikel Arteta', nationality: 'Espanha', rep: 89, titles: 3 },
  che: { name: 'Enzo Maresca', nationality: 'Itália', rep: 85, titles: 4 },
  mun: { name: 'Ruben Amorim', nationality: 'Portugal', rep: 86, titles: 5 },
  avl: { name: 'Unai Emery', nationality: 'Espanha', rep: 87, titles: 11 },
  new: { name: 'Eddie Howe', nationality: 'Inglaterra', rep: 84, titles: 3 },
  tot: { name: 'Ange Postecoglou', nationality: 'Austrália', rep: 83, titles: 8 },
  bha: { name: 'Fabian Hürzeler', nationality: 'Alemanha', rep: 80, titles: 1 },
  whu: { name: 'Graham Potter', nationality: 'Inglaterra', rep: 80, titles: 1 },
  nfo: { name: 'Nuno Espírito Santo', nationality: 'Portugal', rep: 82, titles: 4 },
  bre: { name: 'Thomas Frank', nationality: 'Dinamarca', rep: 80, titles: 0 },
  ful: { name: 'Marco Silva', nationality: 'Portugal', rep: 80, titles: 2 },
  bou: { name: 'Andoni Iraola', nationality: 'Espanha', rep: 81, titles: 0 },
  cry: { name: 'Oliver Glasner', nationality: 'Áustria', rep: 81, titles: 2 },
  eve: { name: 'David Moyes', nationality: 'Escócia', rep: 80, titles: 2 },
  wol: { name: 'Vítor Pereira', nationality: 'Portugal', rep: 80, titles: 5 },
  int_ita: { name: 'Cristian Chivu', nationality: 'Romênia', rep: 84, titles: 1 },
  nap: { name: 'Antonio Conte', nationality: 'Itália', rep: 91, titles: 11 },
  ata: { name: 'Gian Piero Gasperini', nationality: 'Itália', rep: 87, titles: 1 },
  mil: { name: 'Sérgio Conceição', nationality: 'Portugal', rep: 84, titles: 11 },
  juv_ita: { name: 'Igor Tudor', nationality: 'Croácia', rep: 82, titles: 1 },
  rom: { name: 'Claudio Ranieri', nationality: 'Itália', rep: 84, titles: 5 },
  laz: { name: 'Marco Baroni', nationality: 'Itália', rep: 79, titles: 1 },
  fio: { name: 'Raffaele Palladino', nationality: 'Itália', rep: 80, titles: 0 },
  bol_ita: { name: 'Vincenzo Italiano', nationality: 'Itália', rep: 80, titles: 0 },
  tor_ita: { name: 'Paolo Vanoli', nationality: 'Itália', rep: 77, titles: 1 },
  com_ita: { name: 'Cesc Fàbregas', nationality: 'Espanha', rep: 79, titles: 0 },
  bay: { name: 'Vincent Kompany', nationality: 'Bélgica', rep: 86, titles: 3 },
  lev: { name: 'Xabi Alonso', nationality: 'Espanha', rep: 90, titles: 3 },
  bvb: { name: 'Niko Kovač', nationality: 'Croácia', rep: 82, titles: 4 },
  rbl: { name: 'Marco Rose', nationality: 'Alemanha', rep: 82, titles: 4 },
  stu: { name: 'Sebastian Hoeneß', nationality: 'Alemanha', rep: 82, titles: 1 },
  ein: { name: 'Dino Toppmöller', nationality: 'Alemanha', rep: 81, titles: 0 },
  fre: { name: 'Julian Schuster', nationality: 'Alemanha', rep: 78, titles: 0 },
  mai: { name: 'Bo Henriksen', nationality: 'Dinamarca', rep: 78, titles: 0 },
  psg: { name: 'Luis Enrique', nationality: 'Espanha', rep: 93, titles: 17 },
  om: { name: 'Roberto De Zerbi', nationality: 'Itália', rep: 84, titles: 2 },
  mon: { name: 'Adi Hütter', nationality: 'Áustria', rep: 82, titles: 4 },
  lil: { name: 'Bruno Génésio', nationality: 'França', rep: 80, titles: 1 },
  lyo: { name: 'Paulo Fonseca', nationality: 'Portugal', rep: 82, titles: 9 },
  nic: { name: 'Franck Haise', nationality: 'França', rep: 80, titles: 0 },
  len: { name: 'Will Still', nationality: 'Bélgica', rep: 78, titles: 0 },
  ren: { name: 'Habib Beye', nationality: 'Senegal', rep: 77, titles: 0 },
  bre_fra: { name: 'Éric Roy', nationality: 'França', rep: 79, titles: 0 },
  ben: { name: 'Bruno Lage', nationality: 'Portugal', rep: 81, titles: 3 },
  scp: { name: 'Rui Borges', nationality: 'Portugal', rep: 81, titles: 3 },
  fcp: { name: 'Francesco Farioli', nationality: 'Itália', rep: 81, titles: 0 },
  bra_por: { name: 'Carlos Carvalhal', nationality: 'Portugal', rep: 79, titles: 2 },
  vit_por: { name: 'Luís Freire', nationality: 'Portugal', rep: 76, titles: 0 },
  aja: { name: 'John Heitinga', nationality: 'Holanda', rep: 79, titles: 1 },
  psv: { name: 'Peter Bosz', nationality: 'Holanda', rep: 83, titles: 4 },
  fey: { name: 'Robin van Persie', nationality: 'Holanda', rep: 79, titles: 0 },
  cbru: { name: 'Nicky Hayen', nationality: 'Bélgica', rep: 79, titles: 2 },
  and: { name: 'Besnik Hasi', nationality: 'Albânia', rep: 77, titles: 2 },
  gal_tur: { name: 'Okan Buruk', nationality: 'Turquia', rep: 83, titles: 6 },
  fen_tur: { name: 'José Mourinho', nationality: 'Portugal', rep: 91, titles: 26 },
  bes_tur: { name: 'Ole Gunnar Solskjær', nationality: 'Noruega', rep: 80, titles: 3 },
  cel_sco: { name: 'Brendan Rodgers', nationality: 'Irlanda do Norte', rep: 82, titles: 12 },
  ran_sco: { name: 'Barry Ferguson', nationality: 'Escócia', rep: 77, titles: 0 },
  oly_gre: { name: 'José Luis Mendilibar', nationality: 'Espanha', rep: 82, titles: 2 },
  sha_ukr: { name: 'Marino Pušić', nationality: 'Bósnia', rep: 78, titles: 2 },

  // MLS 2027
  mia: { name: 'Javier Mascherano', nationality: 'Argentina', rep: 77, titles: 1 },
  lafc: { name: 'Steve Cherundolo', nationality: 'Estados Unidos', rep: 79, titles: 2 },
  lag: { name: 'Greg Vanney', nationality: 'Estados Unidos', rep: 79, titles: 3 },
  clb: { name: 'Wilfried Nancy', nationality: 'França', rep: 81, titles: 3 },
  cin: { name: 'Pat Noonan', nationality: 'Estados Unidos', rep: 78, titles: 1 },
  sea: { name: 'Brian Schmetzer', nationality: 'Estados Unidos', rep: 79, titles: 3 },
  atl_usa: { name: 'Ronny Deila', nationality: 'Noruega', rep: 78, titles: 5 },
  nycfc: { name: 'Pascal Jansen', nationality: 'Holanda', rep: 77, titles: 1 },
  nyrb: { name: 'Sandro Schwarz', nationality: 'Alemanha', rep: 76, titles: 0 },
  orl: { name: 'Óscar Pareja', nationality: 'Colômbia', rep: 77, titles: 2 },
  phi: { name: 'Bradley Carnell', nationality: 'África do Sul', rep: 76, titles: 0 },
  char: { name: 'Dean Smith', nationality: 'Inglaterra', rep: 77, titles: 1 },
  hou: { name: 'Ben Olsen', nationality: 'Estados Unidos', rep: 75, titles: 1 },
  sdc_usa: { name: 'Mikey Varas', nationality: 'Estados Unidos', rep: 75, titles: 0 },

  // Arábia Saudita 2027
  aln: { name: 'Stefano Pioli', nationality: 'Itália', rep: 83, titles: 2 },
  alh: { name: 'Simone Inzaghi', nationality: 'Itália', rep: 90, titles: 7 },
  ali_ksa: { name: 'Laurent Blanc', nationality: 'França', rep: 84, titles: 12 },
  alah_ksa: { name: 'Matthias Jaissle', nationality: 'Alemanha', rep: 81, titles: 5 },
  alq_ksa: { name: 'Míchel González', nationality: 'Espanha', rep: 79, titles: 4 },
  alsh_ksa: { name: 'Fatih Terim', nationality: 'Turquia', rep: 81, titles: 16 },
  alet_ksa: { name: 'Saad Al-Shehri', nationality: 'Arábia Saudita', rep: 75, titles: 1 },
  neom_ksa: { name: 'Christophe Galtier', nationality: 'França', rep: 81, titles: 4 },

  // Outros do Mundo 2027
  ame_mex: { name: 'André Jardine', nationality: 'Brasil', rep: 83, titles: 6 },
  mty_mex: { name: 'Domènec Torrent', nationality: 'Espanha', rep: 78, titles: 1 },
  tig_mex: { name: 'Guido Pizarro', nationality: 'Argentina', rep: 76, titles: 0 },
  cruz_mex: { name: 'Vicente Sánchez', nationality: 'Uruguai', rep: 76, titles: 1 },
  pach_mex: { name: 'Guillermo Almada', nationality: 'Uruguai', rep: 79, titles: 3 },
  chiv_mex: { name: 'Gerardo Espinoza', nationality: 'México', rep: 75, titles: 1 },
  alah_egy: { name: 'Marcel Koller', nationality: 'Suíça', rep: 81, titles: 10 },
  ain_uae: { name: 'Hernán Crespo', nationality: 'Argentina', rep: 79, titles: 4 },
  kobe_jpn: { name: 'Takayuki Yoshida', nationality: 'Japão', rep: 77, titles: 3 },
  ura_jpn: { name: 'Maciej Skorża', nationality: 'Polônia', rep: 77, titles: 4 },
};

const FALLBACK_COACH_POOL: Record<string, string[]> = {
  bra: ['Marcelo Cabo', 'Hélio dos Anjos', 'Allan Aal', 'Lisca', 'Mozart', 'Claudinei Oliveira', 'Umberto Louzer', 'Eduardo Baptista', 'Guto Ferreira', 'Enderson Moreira', 'Rafael Lacerda', 'Léo Condé', 'Daniel Paulista', 'Jair Ventura', 'Ricardo Catalá'],
  arg: ['Alfredo Berti', 'Walter Ribonetto', 'Pablo Vicó', 'Lucas Bovaglio', 'Sebastián Méndez', 'Facundo Sava', 'Israel Damonte'],
  uru: ['Jadson Viera', 'Ignacio Ithurralde', 'Juan Manuel Olivera', 'Sebastián Eguren', 'Mario Saralegui'],
  col: ['Alberto Gamero', 'Leonel Álvarez', 'Hernán Torres', 'Alexis García', 'Lucas González'],
  chi: ['Miguel Ramírez', 'Jaime García', 'Esteban González', 'Nicolás Núñez', 'Cristián Arán'],
  ecu: ['Paúl Vélez', 'Guillermo Duró', 'Juan Carlos León', 'Geovanny Cumbicus'],
  par: ['Pedro Sarabia', 'Troadio Duarte', 'Felipe Giménez', 'Víctor Bernay'],
  per: ['Tiago Nunes', 'Franco Navarro', 'Gerardo Ameli', 'Ángel Comizzo'],
  bol: ['Eduardo Villegas', 'Joaquín Monasterio', 'Julio César Baldivieso', 'Mauricio Soria'],
  ven: ['Noel Sanvicente', 'Daniel Farías', 'Francesco Stifano', 'Leonardo González'],
  eng: ['Kieran McKenna', 'Scott Parker', 'Ruud van Nistelrooy', 'Michael Carrick', 'Regis Le Bris'],
  esp: ['Jagoba Arrasate', 'Íñigo Pérez', 'José Bordalás', 'Manolo González', 'Diego Martínez'],
  ita: ['Eusebio Di Francesco', 'Roberto D’Aversa', 'Davide Nicola', 'Alessandro Nesta', 'Kosta Runjaic'],
  ger: ['Gerardo Seoane', 'Ralph Hasenhüttl', 'Steffen Baumgart', 'Ole Werner', 'Frank Schmidt'],
  fra: ['Liam Rosenior', 'Carles Martínez', 'Christophe Pélissier', 'Luka Elsner', 'Antoine Kombouaré'],
  por: ['Vasco Matos', 'Petit', 'João Pereira', 'Daniel Sousa', 'César Peixoto'],
  eur: ['Brian Priske', 'Ron Jans', 'Maarten Martens', 'Thorsten Fink', 'Vladan Milojević'],
  usa: ['Caleb Porter', 'Robin Fraser', 'B.J. Callaghan', 'Eric Quill', 'Phil Neville', 'Jesper Sørensen'],
  ksa: ['Cosmin Contra', 'Rodolfo Arruabarrena', 'Péricles Chamusca', 'Noureddine Zekri', 'Paulo Duarte'],
  wor: ['Miguel Cardoso', 'Rhulani Mokwena', 'José Riveiro', 'Antonio Mohamed', 'Renato Paiva', 'Kevin Muscat'],
};

const COUNTRY_NAME_BY_ID: Record<string, string> = {
  bra: 'Brasil',
  arg: 'Argentina',
  uru: 'Uruguai',
  col: 'Colômbia',
  chi: 'Chile',
  ecu: 'Equador',
  par: 'Paraguai',
  per: 'Peru',
  bol: 'Bolívia',
  ven: 'Venezuela',
  eng: 'Inglaterra',
  esp: 'Espanha',
  ita: 'Itália',
  ger: 'Alemanha',
  fra: 'França',
  por: 'Portugal',
  eur: 'Holanda',
  usa: 'Estados Unidos',
  ksa: 'Arábia Saudita',
  wor: 'Internacional',
};

export function getRealManagerForClub(club: Club): RealManagerEntry {
  const exact = REAL_MANAGERS_BY_CLUB_2026[club.id];
  if (exact) return exact;
  const pool = FALLBACK_COACH_POOL[club.countryId] || FALLBACK_COACH_POOL.bra;
  let hash = 0;
  for (let i = 0; i < club.id.length; i++) {
    hash = (hash * 31 + club.id.charCodeAt(i)) % 997;
  }
  const name = pool[Math.abs(hash) % pool.length];
  return {
    name,
    nationality: COUNTRY_NAME_BY_ID[club.countryId] || 'Brasil',
    rep: Math.max(60, Math.min(82, club.reputation - 2)),
    titles: club.realTitles.length > 0 ? Math.min(3, club.realTitles.length) : 0,
  };
}

export interface ResolvedClubManager extends RealManagerEntry {
  isHuman: boolean;
  isUser: boolean;
  isCustomAI: boolean;
}

export function resolveClubManager(
  club: Club,
  save?: {
    currentClubId?: string | null;
    coach?: { name: string; nationality: string; reputationScore: number; careerStats: { titles: number } };
    humanCoaches?: Array<{
      id: string;
      currentClubId: string | null;
      coach: { name: string; nationality: string; reputationScore: number; careerStats: { titles: number } };
    }>;
    activeCoachIndex?: number;
  } | null,
  seasonState?: {
    aiManagers?: Array<{
      id: string;
      name: string;
      nationality: string;
      clubId: string | null;
      reputation: number;
      titles: number;
    }>;
  } | null
): ResolvedClubManager {
  if (save?.humanCoaches && save.humanCoaches.length > 0) {
    const activeIdx = Math.min(save.activeCoachIndex ?? 0, save.humanCoaches.length - 1);
    const matchedIdx = save.humanCoaches.findIndex((h) => h.currentClubId === club.id);
    if (matchedIdx >= 0) {
      const slot = save.humanCoaches[matchedIdx];
      return {
        name: slot.coach.name,
        nationality: slot.coach.nationality,
        rep: slot.coach.reputationScore,
        titles: slot.coach.careerStats.titles,
        isHuman: true,
        isUser: matchedIdx === activeIdx,
        isCustomAI: false,
      };
    }
  } else if (save?.currentClubId === club.id && save.coach) {
    return {
      name: save.coach.name,
      nationality: save.coach.nationality,
      rep: save.coach.reputationScore,
      titles: save.coach.careerStats.titles,
      isHuman: true,
      isUser: true,
      isCustomAI: false,
    };
  }

  const customAI = (seasonState?.aiManagers || []).find((m) => m.clubId === club.id);
  if (customAI) {
    return {
      name: customAI.name,
      nationality: customAI.nationality,
      rep: customAI.reputation,
      titles: customAI.titles,
      isHuman: false,
      isUser: false,
      isCustomAI: true,
    };
  }

  const real = getRealManagerForClub(club);
  return {
    ...real,
    isHuman: false,
    isUser: false,
    isCustomAI: false,
  };
}

export function buildYouthFromRealSeeds(club: Club, existingSeniorNames: Set<string>): YouthPlayer[] {
  const realSeeds = REAL_YOUTH_PROSPECTS_2026[club.id] || [];
  return realSeeds
    .filter((s) => !existingSeniorNames.has(s.name.toLowerCase()))
    .map((s, idx) => ({
      id: `yp_real_${club.id}_${idx}`,
      name: s.name,
      nickname: s.nickname,
      age: s.age,
      nationality: s.nationality,
      primaryPosition: s.pos,
      preferredFoot: s.foot,
      development: s.dev,
      potentialStars: s.stars,
      overall: s.ovr,
      potential: Math.min(94, s.ovr + s.stars * 4),
      estimatedValue: (280 + s.stars * 240 + s.dev * 8) * 1000,
      weeklySalary: 6000 + s.stars * 850,
      characteristics: s.car,
    }));
}
