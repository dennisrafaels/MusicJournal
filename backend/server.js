require('./src/config/env');

const app = require('./src/app');
const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`MusicJournal is listening on port ${port}.`);
});
