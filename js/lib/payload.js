// Готовит значения формы к отправке на бэкенд, управляемый описанием полей
// (см. lib/fields.js). Два конкретных повода, почему это нужно централизованно:
//
// 1. Пустая строка почти никогда не годится для опционального поля: у
//    большинства *string-колонок в схеме — CHECK на регэкспе/enum (пол,
//    серия/номер паспорта и т.д.), а CHECK пропускает только NULL, не ''.
//    У *string-UUID-полей (acquisitionChannelId и т.п.) '' и вовсе не
//    парсится Postgres-ом как uuid (ошибка 22P02) — бэкенд намеренно
//    отображает это как 404 "не найдено", как и любой другой мусорный id.
// 2. *int/*float-поля (adults, sortOrder) не принимают JSON-строку "" —
//    только число или null, иначе decodeJSON падает с 400 "неверный тип поля".
export function sanitizeForApi(fieldsSource, values) {
  const defs = typeof fieldsSource === 'function' ? fieldsSource(values) : fieldsSource;
  const byName = new Map(defs.map((def) => [def.name, def]));

  const result = {};
  for (const [key, value] of Object.entries(values)) {
    const def = byName.get(key);

    if (value === '' || value === undefined) {
      result[key] = null;
      continue;
    }

    result[key] = def && def.type === 'number' ? Number(value) : value;
  }

  return result;
}
