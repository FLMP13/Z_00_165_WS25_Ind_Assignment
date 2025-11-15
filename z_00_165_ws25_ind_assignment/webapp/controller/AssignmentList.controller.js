sap.ui.define([
  "z00165ws25/z00165ws25indassignment/controller/BaseController"
], function (BaseController) {
  "use strict";
  return BaseController.extend("z00165ws25.z00165ws25indassignment.controller.AssignmentList", {
    onPress: function (oEvent) {
      const oItem = oEvent.getParameter("listItem") || oEvent.getSource();
      const oCtx = oItem && oItem.getBindingContext();
      if (!oCtx) { return; }

      const sAssignmentID = oCtx.getProperty("AssignmentID");
      const sTicketID = oCtx.getProperty("TicketID");

      this.getRouter().navTo("Assignment", {
        TicketID: sTicketID,
        AssignmentID: sAssignmentID
      });
    },
    onNavToTechnicians: function () {
      this.getRouter().navTo("Technicians");
    }
  });
});
