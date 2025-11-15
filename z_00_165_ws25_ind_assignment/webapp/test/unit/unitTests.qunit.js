/* global QUnit */
QUnit.config.autostart = false;

sap.ui.getCore().attachInit(function () {
	"use strict";

	sap.ui.require([
		"z00165ws25/z00165ws25indassignment/test/unit/AllTests"
	], function () {
		QUnit.start();
	});
});
