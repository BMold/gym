export const promptComida = (datos: string) => `Analiza la foto de mi comida y estima sus valores nutricionales.
Datos que conozco: ${datos.trim() || 'ninguno'}
Reglas:
- Separa cada alimento y estima sus gramos ya cocido, como se ve.
- Incluye el aceite y las salsas probables como items propios.
- Si una duda cambia mucho el resultado, hazme máximo 2 preguntas antes.
- Los valores son por la porción completa, no por 100 g.
- Responde solo con este JSON:
{"version":1,"tipo":"comida","nombre":"","items":[{"nombre":"","g":0,"kcal":0,"prot":0,"carb":0,"grasa":0}],"confianza":"baja|media|alta"}`;

export const promptEntrenamiento = (nombres: string[], notas: string) => `Convierte mis notas en JSON. Usa solo estos nombres de ejercicio: ${nombres.join('; ')}
Si uno no coincide, ponlo en "sin_reconocer". No inventes datos: usa null si falta el RIR.
Notas: ${notas.trim()}
Responde solo con este JSON:
{"version":1,"tipo":"entrenamiento","series":[{"ejercicio":"","pesoKg":0,"reps":0,"rir":null}],"sin_reconocer":[]}`;
