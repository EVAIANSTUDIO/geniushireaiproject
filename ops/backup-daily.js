#!/usr/bin/env node
/* Runs one snapshot and a fresh isolated restore rehearsal; systemd timer
   must schedule and operator must provide encrypted remote replication. */
'use strict';
const CFG = require('../server/config.js');
const { createBackup, restoreDrill } = require('./backup.js');

(async function() {
  const result = await createBackup(CFG.dbPath, CFG.backupDir);
  const checked = await restoreDrill(result.backup);
  console.log('Yedek ve restore provasi BASARILI: ' + result.info.file +
    ' (sema ' + checked.schema + ', sha256 ' + result.info.sha256 + ')');
})().catch(err=>{
  console.error('Yedek/restore basarisiz: ' + err.message);
  process.exitCode = 1;
});
