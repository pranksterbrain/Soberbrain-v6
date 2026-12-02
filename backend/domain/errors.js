'use strict';

/* Erros de domínio: podem ser traduzidos em respostas HTTP pelo adaptador. */
class DomainError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.name = 'DomainError';
        this.status = status;
    }
}

function fail(message, status) {
    throw new DomainError(message, status);
}

module.exports = { DomainError, fail };
