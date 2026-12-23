-- Add the two products supplied by the store owner.
-- Stock is deliberately set to zero until the owner confirms available quantities.
-- Image URLs are NULL until the supplied photographs are uploaded to the site's public media storage.

INSERT INTO products (
  slug, name_en, name_es, description_en, description_es,
  category, price_eur, price_ngn, stock_quantity, image_url, is_active, is_featured
)
VALUES
(
  'black-curly-wig',
  'Black Curly Wig',
  'Peluca Negra Rizada',
  'A voluminous black curly wig. Contact Beulahairs for availability and product details.',
  'Una peluca negra rizada con volumen. Contacta con Beulahairs para consultar disponibilidad y detalles.',
  'wigs', 130.00, 0, 0, NULL, TRUE, TRUE
),
(
  'vietnamese-raw-hair-wig-28-inch',
  '28-inch Vietnamese Raw Hair Wig',
  'Peluca de Cabello Natural Vietnamita de 28 Pulgadas',
  '28-inch straight Vietnamese raw hair. Contact Beulahairs for availability and further specifications.',
  'Cabello natural vietnamita liso de 28 pulgadas. Contacta con Beulahairs para consultar disponibilidad y más especificaciones.',
  'wigs', 550.00, 0, 0, NULL, TRUE, TRUE
)
ON CONFLICT (slug) DO NOTHING;
