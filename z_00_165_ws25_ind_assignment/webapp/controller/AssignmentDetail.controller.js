sap.ui.define([
  "z00165ws25/z00165ws25indassignment/controller/BaseController",
  "sap/m/MessageToast", "sap/m/MessageBox", "sap/m/MessagePopover",
  "sap/m/MessageItem"
], function (BaseController, MessageToast, MessageBox, MessagePopover, MessageItem) {
  "use strict";

  return BaseController.extend("z00165ws25.z00165ws25indassignment.controller.AssignmentDetail", {

    onInit: function () {
      this.getRouter().getRoute("Assignment").attachPatternMatched(this._onMatched, this);

      this._mm = sap.ui.getCore().getMessageManager();
      this.getView().setModel(this._mm.getMessageModel(), "msg");

      this._oMsgPopover = new MessagePopover({
        items: {
          path: "msg>/",
          template: new MessageItem({
            type: "{msg>type}",
            title: "{msg>message}",
            subtitle: "{msg>additionalText}",
            description: "{msg>description}"
          })
        }
      });
      this.getView().addDependent(this._oMsgPopover);
    },

    _onMatched: function (oEvent) {
      const args = oEvent.getParameter("arguments");
      const oModel = this.getView().getModel();

      const sPath = oModel.createKey("/Assignment", {
        AssignmentID: args.AssignmentID,
        TicketID: args.TicketID
      });

      this.getView().bindElement({ path: sPath });

      const sTicketPath = oModel.createKey("/Ticket", { TicketID: args.TicketID });
      oModel.read(sTicketPath, {
        success: (oData) => { this._reqHours = oData.RequiredHours; },
        error: () => { this._reqHours = null; } 
      });
    },

    _openMessagesIfAny: function () {
      const aMsgs = this._mm.getMessageModel().getData();
      if (!aMsgs || !aMsgs.length) { return false; }

      const oErr = aMsgs.find(m => m.type === "Error") || aMsgs[0];

      let sUserText = oErr.message || "An error occurred.";
      if (/already has assignment/i.test(sUserText)) {
        sUserText = "This technician is already booked in that time window. Please pick another time or technician.";
      }

      sap.m.MessageBox.error(sUserText, {
        details: aMsgs.map(m => m.message).join("\n"),
        actions: [sap.m.MessageBox.Action.CLOSE]
      });
      return aMsgs.some(m => m.type === "Error");
    },

    _clearMessages: function () { this._mm.removeAllMessages(); },

    _precheckAssignment: function () {
      const oCtx = this.getView().getBindingContext();
      if (!oCtx) { return false; }

      const s = oCtx.getProperty("PlannedStartTs"); 
      const e = oCtx.getProperty("PlannedEndTs");
      const tech = oCtx.getProperty("TechnicianID");

      if (!tech) {
        MessageBox.error("Please choose a technician.");
        return false;
      }
      if (!s || !e) {
        MessageBox.error("Please enter both planned start and end.");
        return false;
      }
      if (s >= e) {
        MessageBox.error("Planned start must be before planned end.");
        return false;
      }

      const req = this._reqHours;
      if (req != null) {
        const hours = (e - s) / 36e5; 
        if (Math.abs(hours - req) > 1e-4) {
          MessageBox.error(`Duration (${hours}h) must equal required hours (${req}h).`);
          return false;
        }
      }

      return true;
    },

    onSave: function () {
      if (!this._precheckAssignment()) { return; }

      this.getView().getModel().submitChanges({
        success: () => {
          if (this._openMessagesIfAny()) { return; }
          MessageToast.show("Saved");
        },
        error: (e) => MessageBox.error(e?.message || "Save failed")
      });
    },

    onDelete: function () {
      const oCtx = this.getView().getBindingContext();
      if (!oCtx) { return; }

      this.getView().getModel().remove(oCtx.getPath(), {
        success: () => {
          MessageToast.show("Assignment deleted");
          this.getRouter().navTo("Assignments");
        },
        error: (e) => MessageBox.error(e?.message || "Delete failed")
      });
    }
  });
});
