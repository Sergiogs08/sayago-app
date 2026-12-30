/** Desde dónde mira la cámara cuando el ángulo de su ficha enseñaba poco músculo. Medido, no elegido: se cuenta cuánto fuego se ve cada 30 grados, con la máquina delante, y se coge el ángulo más cercano que enseña casi todo. Donde ese ángulo aplastaba el gesto (flexiones, puentes, sentadillas) manda el tres cuartos */
export const GIROS: Record<string, number> = {
  'press-inclinado-manc': 115, 'press-maquina': 20, 'cruce-polea': 15, 'remo-polea': 210, 'press-militar': 20, 'curl-barra': 25, 'curl-inclinado': 10, prensa: 115,
  'curl-femoral-tumbado': 145, abduccion: 90, 'crunch-polea': 40, 'elevacion-piernas': 20, 'plancha-lateral': 315, 'serrato-polea': 55, 'curl-muneca': 75,
  'tibial-maquina': 25, 'trx-remo': 205, 'trx-remo-una-mano': 160, 'trx-curl': 190, 'trx-femoral': 40, 'remo-maquina': 210, 'press-hombro-maquina': 25,
  'press-militar-multipower': 20, 'remo-discos': 200, 'curl-femoral-pie': 130, 'gemelo-prensa': 100, 'hip-thrust-maquina': 25, 'patada-gluteo-maquina': 135,
  'triceps-maquina': 225, 'crunch-maquina': 15, 'lumbar-maquina': 140, jalon: 150, 'jalon-neutro': 150, 'jalon-supino': 150, 'jalon-estrecho': 150, 'jalon-una': 150, 'remo-polea-una': 150, 'cruce-polea-baja': 10, 'abduccion-polea': 50,
  lenador: 340, 'curl-concentrado': 20, 'press-arnold': 20, 'pajaros-manc': 80, 'sentadilla-goblet': 75, 'buenos-dias': 140, 'paseo-granjero': 125, flexiones: 335,
  'crunch-suelo': 300, 'press-inclinado-barra': 40, 'press-declinado-barra': 140, 'aperturas-inclinadas': 110, 'aperturas-polea': 75, 'press-polea': 15,
  'press-multipower': 135, 'flexiones-inclinadas': 25, 'flexiones-declinadas': 25, 'flexiones-diamante': 150, 'remo-supino': 135, 'remo-polea-ancho': 195,
  'remo-invertido': 140, 'peso-muerto-parcial': 140, superman: 130, 'elevacion-frontal': 20, 'elevacion-frontal-polea': 25, 'elevacion-lateral-sentado': 45,
  'elevacion-y': 130, 'press-landmine': 315, 'flexiones-pica': 30, 'curl-arana': 15, 'curl-scott-ez': 40, 'curl-scott-manc': 40, 'triceps-cruzado': 145,
  'fondos-banco': 105, 'curl-muneca-inverso': 80, colgado: 240, sissy: 40, 'prensa-alta': 105, 'curl-femoral-tumbado-una': 145, 'curl-femoral-sentado-una': 110, ghr: 135,
  'extension-inversa': 150, 'sentadilla-libre': 75, 'puente-gluteo': 50, 'patada-cuadrupedia': 135, 'aduccion-polea': 330, 'tibial-pared': 45, 'perro-pajaro': 145,
  'bicho-muerto': 90, hueco: 55, 'elevacion-piernas-tumbado': 130, 'crunch-inverso': 140, 'giro-ruso': 55, 'crunch-declinado': 35, 'elevacion-rodillas': 20,
  'inclinacion-lateral': 30, 'press-hombro-discos': 20, 'press-plano-maquina': 145, 'remo-bajo-discos': 200, 'jalon-frontal-discos': 160, 'aduccion-pie-maquina': 325,
  'gemelo-burro': 145, 'remo-discos-una': 160, 'jalon-maquina-una': 160, 'press-hombro-discos-una': 15, 'sentadilla-landmine': 80, swing: 140,
  'sentadilla-sumo-pesa': 145, 'zancada-lateral': 115, 'subida-lateral': 60, 'prensa-estrecha': 80, 'peso-muerto-mancuernas': 140, 'remo-gorila': 100, 'curl-predicador': 310, 'remo-multipower': 165, 'pullover-maquina': 40,
}
