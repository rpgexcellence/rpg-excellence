import "server-only";
import {dispatchRegulatoryNotifications} from "./aviation-regulatory-notification-server.js";
import {SOURCES,fetchListing} from "./aviation-regulatory-monitor.mjs";

import {runRegulatoryScanCore} from "./aviation-regulatory-scan-core.mjs";
export async function runRegulatoryScan(db,options){
 return runRegulatoryScanCore(db,options,{sources:SOURCES,fetchListing,dispatchRegulatoryNotifications});
}