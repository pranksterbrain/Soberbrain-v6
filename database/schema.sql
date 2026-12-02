-- Soberbrain 3.2: MySQL 8+ e MariaDB 10.4+ (XAMPP).
CREATE TABLE IF NOT EXISTS usuarios (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(60) NOT NULL,
    email VARCHAR(120) NOT NULL,
    senha VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_usuarios_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS substancias (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(120) NOT NULL,
    categoria VARCHAR(120) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_substancias_nome (nome)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS registros (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    data DATE NOT NULL,
    humor TINYINT UNSIGNED NULL,
    atividade VARCHAR(60) NULL,
    nota VARCHAR(2000) NOT NULL DEFAULT '',
    quantidade VARCHAR(60) NOT NULL DEFAULT '',
    substancia_id INT UNSIGNED NULL,
    consumo VARCHAR(10) NULL,
    PRIMARY KEY (id),
    KEY idx_registros (usuario_id, substancia_id, data),
    KEY idx_registros_data (usuario_id, data, id),
    CONSTRAINT fk_registros_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    CONSTRAINT fk_registros_substancia FOREIGN KEY (substancia_id) REFERENCES substancias(id),
    CHECK (humor BETWEEN 1 AND 5),
    CHECK (consumo IN ('uso','sem_uso','vontade')),
    CHECK ((substancia_id IS NULL AND consumo IS NULL) OR (substancia_id IS NOT NULL AND consumo IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS metas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    titulo VARCHAR(80) NOT NULL,
    tipo VARCHAR(16) NOT NULL,
    substancia_id INT UNSIGNED NULL,
    inicio DATE NOT NULL,
    dias SMALLINT UNSIGNED NOT NULL,
    limite SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    atividade VARCHAR(60) NULL,
    PRIMARY KEY (id),
    KEY idx_metas (usuario_id),
    CONSTRAINT fk_metas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    CONSTRAINT fk_metas_substancia FOREIGN KEY (substancia_id) REFERENCES substancias(id),
    CHECK (tipo IN ('abstinencia','reducao','bemestar')),
    CHECK (dias BETWEEN 1 AND 3650),
    CHECK ((tipo='bemestar' AND substancia_id IS NULL) OR (tipo<>'bemestar' AND substancia_id IS NOT NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS conquistas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    meta_id INT UNSIGNED NOT NULL,
    ciclo DATE NOT NULL,
    data DATE NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_conquistas_ciclo (meta_id, ciclo),
    CONSTRAINT fk_conquistas_meta FOREIGN KEY (meta_id) REFERENCES metas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS diario_detalhes (
    registro_id INT UNSIGNED NOT NULL,
    sono DOUBLE NULL,
    energia TINYINT UNSIGNED NULL,
    estresse TINYINT UNSIGNED NULL,
    PRIMARY KEY (registro_id),
    CONSTRAINT fk_detalhes_registro FOREIGN KEY (registro_id) REFERENCES registros(id) ON DELETE CASCADE,
    CHECK (sono BETWEEN 0 AND 24),
    CHECK (energia BETWEEN 1 AND 5),
    CHECK (estresse BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS diario_atividades (
    registro_id INT UNSIGNED NOT NULL,
    atividade VARCHAR(60) NOT NULL,
    PRIMARY KEY (registro_id, atividade),
    CONSTRAINT fk_atividades_registro FOREIGN KEY (registro_id) REFERENCES registros(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS diario_substancias (
    registro_id INT UNSIGNED NOT NULL,
    substancia_id INT UNSIGNED NOT NULL,
    consumo VARCHAR(10) NOT NULL,
    quantidade VARCHAR(60) NOT NULL DEFAULT '',
    horario VARCHAR(5) NOT NULL DEFAULT '',
    contexto VARCHAR(160) NOT NULL DEFAULT '',
    vontade TINYINT UNSIGNED NULL,
    PRIMARY KEY (registro_id, substancia_id),
    CONSTRAINT fk_ds_registro FOREIGN KEY (registro_id) REFERENCES registros(id) ON DELETE CASCADE,
    CONSTRAINT fk_ds_substancia FOREIGN KEY (substancia_id) REFERENCES substancias(id),
    CHECK (consumo IN ('uso','sem_uso','vontade')),
    CHECK (vontade BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;


-- Calendário: favoritos pertencem ao usuário e à data, não ao registro.
CREATE TABLE IF NOT EXISTS favoritos_calendario (
    usuario_id INT UNSIGNED NOT NULL,
    data DATE NOT NULL,
    PRIMARY KEY (usuario_id, data),
    CONSTRAINT fk_favoritos_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- Identidades externas: uma conta pode ter Google e Discord sem duplicar dados.
CREATE TABLE IF NOT EXISTS usuarios_oauth (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    usuario_id INT UNSIGNED NOT NULL,
    provedor VARCHAR(16) NOT NULL,
    provedor_id VARCHAR(255) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_oauth_identidade (provedor, provedor_id),
    UNIQUE KEY uq_oauth_usuario_provedor (usuario_id, provedor),
    CONSTRAINT fk_oauth_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

-- MVP 6: preferências opcionais, sem alterar registros ou contas já existentes.
CREATE TABLE IF NOT EXISTS preferencias_usuario (
    usuario_id INT UNSIGNED NOT NULL,
    tema VARCHAR(16) NOT NULL DEFAULT 'claro',
    lembrete_hora VARCHAR(5) NULL,
    PRIMARY KEY (usuario_id),
    CONSTRAINT fk_preferencias_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id) ON DELETE CASCADE,
    CHECK (tema IN ('claro','contraste'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
