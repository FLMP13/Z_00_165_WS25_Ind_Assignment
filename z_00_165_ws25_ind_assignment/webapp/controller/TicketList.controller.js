sap.ui.define([
  "z00165ws25/z00165ws25indassignment/controller/BaseController", "sap/ui/model/json/JSONModel",
  "sap/m/MessageToast", "sap/m/MessageBox", "sap/ui/core/Fragment", "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/ui/model/Sorter"
], function (BaseController, JSONModel, MessageToast, MessageBox, Fragment, Filter, FilterOperator, Sorter) {
  "use strict";

  function initFilterState() {
    return {
      assetKey: "",
      locationKey: "",
      priorityKey: "",
      statusKey: "",
      hoursSort: "",
      assets: [{ key: "", text: "(All)" }],
      locations: [{ key: "", text: "(All)" }]
    };
  }

  function defaults() {
    return {
      AssetID: "",
      Description: "",
      Priority: "M",
      RequiredHours: "1.00",
      PlannedStartTs: null,
      PlannedEndTs: null,
      Location: ""
    };
  }
  return BaseController.extend("z00165ws25.z00165ws25indassignment.controller.TicketList", {

    fmtLocation: function (sAssetID) {
      const m = this.getView().getModel("vh");
      if (!m || !sAssetID) { return ""; }
      const loc = m.getProperty("/assetById/" + sAssetID + "/Location");
      return loc || "";
    },
    onInit: function () {

      const oVM = new JSONModel({ createTicket: defaults() });
      this.getView().setModel(oVM, "createTicket");
      this.getView().setModel(new JSONModel(initFilterState()), "fl");
      this.getOwnerComponent().getModel().setUseBatch(true);
      this._loadAssetLookup();
    },

    _loadAssetLookup: function () {
      const oModel = this.getOwnerComponent().getModel();
      if (!oModel) {
        setTimeout(() => this._loadAssetLookup(), 0);
        return;
      }

      oModel.metadataLoaded().then(() => {
        oModel.read("/Asset", {
          urlParameters: { "$select": "AssetID,MachineName,Location" },
          success: (oData) => {
            const byId = {};
            const assets = [];
            const locSet = new Set();

            (oData.results || []).forEach(a => {
              byId[a.AssetID] = a;
              assets.push({ key: a.AssetID, text: a.MachineName || a.AssetID });
              if (a.Location) { locSet.add(a.Location); }
            });

            this.getView().setModel(new JSONModel({ assetById: byId }), "vh");

            assets.sort((x, y) => x.text.localeCompare(y.text));
            const locations = Array.from(locSet).sort().map(l => ({ key: l, text: l }));

            assets.unshift({ key: "", text: "(All)" });
            locations.unshift({ key: "", text: "(All)" });

            const fl = this.getView().getModel("fl");
            fl.setProperty("/assets", assets);
            fl.setProperty("/locations", locations);
          },
          error: () => {
            this.getView().setModel(new JSONModel({ assetById: {} }), "vh");
            const fl = this.getView().getModel("fl");
            fl.setProperty("/assets", [{ key: "", text: "(All)" }]);
            fl.setProperty("/locations", [{ key: "", text: "(All)" }]);
          }
        });
      });
    },

    onOpenFilterDialog: function () {
      if (this._oFilterDlg) { this._oFilterDlg.open(); return; }
      Fragment.load({
        name: "z00165ws25.z00165ws25indassignment.fragments.TicketListFilters",
        controller: this
      }).then(dlg => {
        this._oFilterDlg = dlg;
        this.getView().addDependent(dlg);
        dlg.open();
      });
    },

    onFilterCancel: function () {
      if (this._oFilterDlg) { this._oFilterDlg.close(); }
    },

    onFilterReset: function () {
      const fl = this.getView().getModel("fl");
      fl.setProperty("/assetKey", "");
      fl.setProperty("/locationKey", "");
      fl.setProperty("/priorityKey", "");
      fl.setProperty("/statusKey", "");
      fl.setProperty("/hoursSort", "");
      this._applyFiltersAndSorters();
    },

    onFilterApply: function () {
      this._applyFiltersAndSorters();
      if (this._oFilterDlg) { this._oFilterDlg.close(); }
    },

    _getAssetIdsForLocation: function (sLocation) {
      if (!sLocation) { return []; }
      const vh = this.getView().getModel("vh");
      if (!vh) { return []; }
      const map = vh.getProperty("/assetById") || {};
      const ids = [];
      for (const id in map) {
        if (Object.prototype.hasOwnProperty.call(map, id)) {
          if ((map[id]?.Location || "") === sLocation) {
            ids.push(id);
          }
        }
      }
      return ids;
    },

    _applyFiltersAndSorters: function () {
      const oTable = this.byId("tblTickets");
      const oBinding = oTable && oTable.getBinding("items");
      if (!oBinding) { return; }

      const fl = this.getView().getModel("fl").getData();
      const aFilters = [];

      if (fl.priorityKey) {
        aFilters.push(new sap.ui.model.Filter("Priority", sap.ui.model.FilterOperator.EQ, fl.priorityKey));
      }
      if (fl.statusKey) {
        aFilters.push(new sap.ui.model.Filter("Status", sap.ui.model.FilterOperator.EQ, fl.statusKey));
      }
      if (fl.assetKey) {
        aFilters.push(new sap.ui.model.Filter("AssetID", sap.ui.model.FilterOperator.EQ, fl.assetKey));
      }

      if (!fl.assetKey && fl.locationKey) {
        const aIds = this._getAssetIdsForLocation(fl.locationKey);
        if (aIds.length > 0) {
          aFilters.push(new sap.ui.model.Filter({
            filters: aIds.map(id => new sap.ui.model.Filter("AssetID", sap.ui.model.FilterOperator.EQ, id)),
            and: false
          }));
        } else {
          aFilters.push(new sap.ui.model.Filter("AssetID", sap.ui.model.FilterOperator.EQ, "__NO_MATCH__"));
        }
      }

      const aSorters = [];
      if (fl.hoursSort === "ASC") {
        aSorters.push(new sap.ui.model.Sorter("RequiredHours", false));
      } else if (fl.hoursSort === "DESC") {
        aSorters.push(new sap.ui.model.Sorter("RequiredHours", true));
      }
      aSorters.push(new sap.ui.model.Sorter("TicketID", false));

      oBinding.sort(aSorters);
      oBinding.filter(aFilters);
    },

    onOpenCreateDialog: function () {
      const vm = this.getView().getModel("createTicket");
      vm.setData({ createTicket: defaults() });
      if (!this._oCreateDlg) {
        sap.ui.core.Fragment.load({
          name: "z00165ws25.z00165ws25indassignment.fragments.CreateTicket",
          controller: this
        }).then(dlg => { this._oCreateDlg = dlg; this.getView().addDependent(dlg); dlg.open(); });
      } else {
        this._oCreateDlg.open();
      }
    },
    onCreateDialogAfterClose: function () {
      this.getView().getModel("createTicket").setData({ createTicket: defaults() });
    },

    onAssetChange: function (oEvent) {
      const key = oEvent.getSource().getSelectedKey();
      this.getView().getModel("createTicket").setProperty("/createTicket/AssetID", key);
      const vh = this.getView().getModel("vh");
      const loc = vh && key ? vh.getProperty("/assetById/" + key + "/Location") : "";
      this.getView().getModel("createTicket").setProperty("/createTicket/Location", loc || "");
    },

    onCreateCancel: function () { this._oCreateDlg.close(); },
    onCreateDialogAfterClose: function () {

      this.getView().getModel("createTicket").setData({ createTicket: defaults() });
    },

    onCreateSave: function () {
      var oModel = this.getView().getModel();
      var oData = this.getView().getModel("createTicket").getProperty("/createTicket");

      if (!oData.AssetID || String(oData.AssetID).trim() === "") { return MessageBox.error("Please choose an Asset."); }
      if (!oData.Description) { return MessageBox.error("Please enter a description."); }
      if (!oData.Priority) { return MessageBox.error("Please choose a priority."); }

      var required = parseFloat(oData.RequiredHours);
      if (isNaN(required) || required <= 0) {
        return MessageBox.error("Required hours must be > 0.");
      }
      var payload = {
        AssetID: oData.AssetID,
        Description: oData.Description,
        Priority: oData.Priority,
        RequiredHours: required.toFixed(2)
      };

      var that = this;
      oModel.create("/Ticket", payload, {
        success: function () {
          MessageToast.show("Ticket created");
          that._oCreateDlg.close();
          var oTable = that.byId("tblTickets");
          oTable.getBinding("items").refresh();
        },
        error: function (e) {
          MessageBox.error(e?.message || "Create failed");
        }
      });
    },

    onPress: function (oEvent) {
      const oItem = oEvent.getParameter("listItem") || oEvent.getParameter("item");
      if (!oItem) { return; }

      const oCtx = oItem.getBindingContext();
      if (!oCtx) { return; }

      const sId = oCtx.getProperty("TicketID");
      this.getRouter().navTo("Ticket", { TicketID: sId });
    },
    onRefresh: function () { this.getView().getModel().refresh(true); },
    onNavAssignments: function () { this.getRouter().navTo("Assignments"); }
  });
});
