/**
 * eslint-disable @sap/ui5-jsdocs/no-jsdoc
 */

sap.ui.define([
    "sap/ui/core/UIComponent",
    "sap/ui/Device",
    "z00165ws25/z00165ws25indassignment/model/models"
],
    function (UIComponent, Device, models) {
        "use strict";

        return UIComponent.extend("z00165ws25.z00165ws25indassignment.Component", {
            metadata: {
                manifest: "json"
            },

            /**
             * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
             * @public
             * @override
             */
            init: function () {
                // call the base component's init function
                UIComponent.prototype.init.apply(this, arguments);

                // enable routing
                this.getRouter().initialize();

                const oModel = this.getModel(); // default ODataModel from manifest
                if (oModel && oModel.isA("sap.ui.model.odata.v2.ODataModel")) {
                    oModel.setUseBatch(true);
                    oModel.setDefaultBindingMode(sap.ui.model.BindingMode.TwoWay);
                    oModel.setRefreshAfterChange(true);
                    // BO scope = collect all messages for affected BO graph (incl. children)
                    oModel.setMessageScope(sap.ui.model.odata.MessageScope.BusinessObject);
                }

                // Register the global MessageManager on the root control
                const oMM = sap.ui.getCore().getMessageManager();
                oMM.registerObject(this.getRootControl(), true);

                // set the device model
                this.setModel(models.createDeviceModel(), "device");
            }
        });
    }
);