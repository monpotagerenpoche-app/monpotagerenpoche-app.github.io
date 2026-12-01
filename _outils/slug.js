/* Adresse d'une plante sur le site : « Haricot vert nain » → « haricot-vert-nain », « Œillet d'Inde » → « oeillet-d-inde ». */
module.exports = n => n.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
