// Pacotes CJS (ex.: @nestjs/throttler) fazem require() do @nestjs/common, que é ESM.
// O Jest acusa ciclo se esse require ocorrer durante a avaliação do grafo ESM do teste;
// carregar o núcleo do Nest antes garante que ele já esteja avaliado.
import '@nestjs/common';
import '@nestjs/core';

// Logs HTTP só poluem a saída dos testes.
process.env.LOG_LEVEL = 'error';
