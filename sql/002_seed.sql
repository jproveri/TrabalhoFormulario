INSERT INTO users (name) VALUES
('Alice'),
('Bob');

INSERT INTO questions (text) VALUES
('Qual a capital do Brasil?'),
('Quanto é 2 + 2?');

INSERT INTO answers (question_id, text, is_correct) VALUES
(1, 'Brasília', true),
(1, 'Rio de Janeiro', false),
(1, 'São Paulo', false),
(2, '3', false),
(2, '4', true),
(2, '5', false);
