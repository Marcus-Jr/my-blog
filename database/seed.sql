insert into categories (name, slug, description) values
  ('Desenvolvimento de Software', 'desenvolvimento-de-software', 'Código, linguagens e boas práticas'),
  ('Engenharia de Software',      'engenharia-de-software',      'Arquitetura, testes e processos'),
  ('Banco de Dados',              'banco-de-dados',              'Modelagem, SQL e desempenho'),
  ('Inteligência Artificial',     'inteligencia-artificial',     'IA aplicada ao desenvolvimento'),
  ('Cibersegurança',              'ciberseguranca',              'Segurança como parte do design'),
  ('Cloud Computing',             'cloud-computing',             'Infraestrutura, custo e operação'),
  ('Carreira e Tecnologia',       'carreira-e-tecnologia',       'Trabalho, estudo e crescimento')
on conflict (slug) do nothing;
