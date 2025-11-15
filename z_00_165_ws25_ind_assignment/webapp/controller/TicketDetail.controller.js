sap.ui.define([
  "z00165ws25/z00165ws25indassignment/controller/BaseController",
  "sap/m/MessageToast", "sap/m/MessageBox", "sap/m/MessagePopover",
  "sap/m/MessageItem"
], function (BaseController, MessageToast, MessageBox, MessagePopover, MessageItem) {
  "use strict";
  return BaseController.extend("z00165ws25.z00165ws25indassignment.controller.TicketDetail", {
    onInit: function () {
      this.getRouter().getRoute("Ticket").attachPatternMatched(this._onMatched, this);
      this._mm = sap.ui.getCore().getMessageManager();
      this.getView().setModel(this._mm.getMessageModel(), "msg");

      this.getView().setModel(new sap.ui.model.json.JSONModel({ location: "" }), "aux");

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
  const sId   = oEvent.getParameter("arguments").TicketID;
  const oView = this.getView();
  const oModel = oView.getModel();

  const sPath = oModel.createKey("/Ticket", { TicketID: sId });

  if (this._eb) {
    this._eb.detachChange(this._onHeaderBindingChange, this);
    this._eb.detachDataReceived(this._onHeaderDataReceived, this);
  }

  oView.bindElement({ path: sPath, parameters: { expand: "to_Assignments" } });

  if (this._eb) {
    this._eb.attachChange(this._onHeaderBindingChange, this);
    this._eb.attachDataReceived(this._onHeaderDataReceived, this);
  }

  const ctx = oView.getBindingContext();
  if (ctx) {
    this._resolveAssetLocation(ctx.getProperty("AssetID"));
  }
},

_onHeaderDataReceived: function () {
  const ctx = this.getView().getBindingContext();
  this._resolveAssetLocation(ctx ? ctx.getProperty("AssetID") : null);
},

_onHeaderBindingChange: function () {
  const ctx = this.getView().getBindingContext();
  this._resolveAssetLocation(ctx ? ctx.getProperty("AssetID") : null);
},

    onExit: function () {
  if (this._eb) {
    this._eb.detachChange(this._onHeaderBindingChange, this);
    this._eb.detachDataReceived(this._onHeaderDataReceived, this);
  }
  if (this._oMsgPopover) { this._oMsgPopover.destroy(); }
},
    _resolveAssetLocation: function (sAssetID) {
  const oAux   = this.getView().getModel("aux");
  const oModel = this.getView().getModel();

  if (!sAssetID) { oAux.setProperty("/location", ""); this._lastAsset = null; return; }
  if (this._lastAsset === sAssetID) { return; }
  this._lastAsset = sAssetID;

  oModel.metadataLoaded().then(() => {
    const sAssetPath = oModel.createKey("/Asset", { AssetID: sAssetID });
    oModel.read(sAssetPath, {
      urlParameters: { "$select": "Location" },
      success: (d) => oAux.setProperty("/location", d.Location || ""),
      error:   ()  => oAux.setProperty("/location", "")
    });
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
    _precheckAssignments: function () {
      const oTbl = this.byId("tblAssign");
      const aCtxs = oTbl.getBinding("items").getCurrentContexts();
      const req = this.getView().getBindingContext().getProperty("RequiredHours"); 

      for (const ctx of aCtxs) {
        const s = ctx.getProperty("PlannedStartTs");
        const e = ctx.getProperty("PlannedEndTs");
        const tech = ctx.getProperty("TechnicianID");

        if (!tech) {
          sap.m.MessageBox.error("Please choose a technician.");
          return false;
        }
        if (!s || !e) {
          sap.m.MessageBox.error("Please enter both planned start and end.");
          return false;
        }
        if (s >= e) {
          sap.m.MessageBox.error("Planned start must be before planned end.");
          return false;
        }
        const hours = (e - s) / 36e5; 
        if (req != null && Math.abs(hours - req) > 1e-4) {
          sap.m.MessageBox.error(`Duration (${hours}h) must equal required hours (${req}h).`);
          return false;
        }
      }
      return true;
    },
    onSave: function () {
      if (!this._precheckAssignments()) { return; }

      const oView = this.getView();
      const oModel = oView.getModel();
      const oCtx = oView.getBindingContext();
      const sPath = oCtx && oCtx.getPath();

      this._clearMessages && this._clearMessages();

      oModel.submitChanges({
        success: () => {
          if (this._openMessagesIfAny && this._openMessagesIfAny()) { return; }

          if (sPath) {
            oModel.read(sPath, {
              parameters: { expand: "to_Assignments" }, 
              success: () => {
          
                oModel.updateBindings(true);

                const oAppComponent = this.getOwnerComponent && this.getOwnerComponent();
                if (oAppComponent && oAppComponent.byId) {
                  const oTicketsTable = oAppComponent.byId("tblTickets"); 
                  if (oTicketsTable && oTicketsTable.getBinding) {
                    const oBinding = oTicketsTable.getBinding("items");
                    if (oBinding && oBinding.refresh) { oBinding.refresh(); }
                  }
                }

                sap.m.MessageToast.show("Assignment saved");
              },
              error: () => {
                oModel.refresh(true);
                sap.m.MessageToast.show("Assignment saved");
              }
            });
          } else {
            oModel.refresh(true);
            sap.m.MessageToast.show("Assignment saved");
          }
        },
        error: (e) => sap.m.MessageBox.error((e && e.message) || "Save failed")
      });
    },
    _clearMessages: function () { this._mm.removeAllMessages(); },
    onAddAssignment: function () {
      const oCtx = this.getView().getBindingContext();
      if (!oCtx) { return; }

      const sNav = oCtx.getPath() + "/to_Assignments";
      const oModel = this.getView().getModel();

      const oNewAssignment = {
        TechnicianID: "", 
        Notes: "New assignment"
      };

      oModel.create(sNav, oNewAssignment, {
        success: () => {
          oModel.read(oCtx.getPath(), { success: () => oModel.updateBindings(true) });
          sap.m.MessageToast.show("Assignment created");
        },
        error: (e) => sap.m.MessageBox.error(e.message || "Assignment creation failed")
      });
    },
    onDeleteAssignment: function () {
      const oTable = this.byId("tblAssign");
      const oItemCtx = oTable.getSelectedItem()?.getBindingContext();
      if (!oItemCtx) { sap.m.MessageToast.show("Select an assignment"); return; }

      const oModel = this.getView().getModel();
      const sParentPath = this.getView().getBindingContext().getPath();

      oModel.remove(oItemCtx.getPath(), {
        refreshAfterChange: false,
        success: () => {
          oModel.read(sParentPath, {
            urlParameters: { "$expand": "to_Assignments" },
            success: () => oModel.updateBindings(true),
            error: () => oModel.refresh(true)
          });
          sap.m.MessageToast.show("Assignment deleted");
        },
        error: (e) => sap.m.MessageBox.error(e.message || "Delete failed")
      });
    },
    onDeleteTicket: function () {
      const oCtx = this.getView().getBindingContext();
      if (!oCtx) { return; }
      this.getView().getModel().remove(oCtx.getPath(), {
        success: () => {
          sap.m.MessageToast.show("Ticket deleted");
          this.getRouter().navTo("Tickets");
        },
        error: (e) => sap.m.MessageBox.error(e.message || "Delete failed")
      });
    }
  });
});
