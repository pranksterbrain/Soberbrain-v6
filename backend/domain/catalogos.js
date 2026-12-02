'use strict';

/* Vocabulários compartilhados pelas regras de negócio. */
const activities = Object.freeze([
    'Exercício', 'Estudo', 'Trabalho', 'Descanso', 'Lazer', 'Social',
    'Ansiedade', 'Conflito', 'Sono', 'Alimentação', 'Autocuidado',
    'Terapia', 'Meditação', 'Leitura', 'Música', 'Família', 'Amigos',
    'Solidão', 'Tédio', 'Comemoração', 'Estresse', 'Dor'
]);

const goalActivities = Object.freeze(['humor', ...activities]);
const consumption = Object.freeze(['uso', 'sem_uso', 'vontade']);
const goalTypes = Object.freeze(['abstinencia', 'reducao', 'bemestar']);

module.exports = { activities, goalActivities, consumption, goalTypes };
