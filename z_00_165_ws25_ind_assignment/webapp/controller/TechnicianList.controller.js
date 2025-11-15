sap.ui.define([
    "z00165ws25/z00165ws25indassignment/controller/BaseController",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Dialog", "sap/m/Button", "sap/m/Label", "sap/m/Input",
    "sap/ui/layout/form/SimpleForm"
], function (BaseController, MessageToast, MessageBox, Dialog, Button, Label, Input, SimpleForm) {
    "use strict";

    return BaseController.extend("z00165ws25.z00165ws25indassignment.controller.TechnicianList", {

        onNavBack: function () { this.getRouter().navTo("AssignmentList"); },

        _getTable: function () { return this.byId("tblTech"); },
        _getSelectedContext: function () {
            const oItem = this._getTable().getSelectedItem();
            return oItem ? oItem.getBindingContext() : null;
        },

        onAdd: function () {
            this._openDialog("Create Technician", null, (payload) => {
                const oModel = this.getView().getModel();
                delete payload.TechnicianID;
                oModel.create("/Technician", payload, {
                    success: () => MessageToast.show("Technician created"),
                    error: (e) => this._showODataError(e)
                });
            });
        },

        onEdit: function (oEvent) {
            const oCtx = oEvent?.getSource?.().getBindingContext?.() || this._getSelectedContext();
            if (!oCtx) { MessageToast.show("Select a row first"); return; }

            const data = oCtx.getObject();
            this._openDialog(`Edit ${data.TechnicianID}`, data, (payload) => {
                const oModel = this.getView().getModel();
                delete payload.TechnicianID;
                oModel.update(oCtx.getPath(), payload, {
                    success: () => MessageToast.show("Technician updated"),
                    error: (e) => this._showODataError(e)
                });
            });
        },

        onDelete: function () {
            const oCtx = this._getSelectedContext();
            if (!oCtx) { MessageToast.show("Select a row first"); return; }

            MessageBox.confirm("Delete selected technician?", {
                onClose: (action) => {
                    if (action !== MessageBox.Action.OK) { return; }
                    this.getView().getModel().remove(oCtx.getPath(), {
                        success: () => MessageToast.show("Technician deleted"),
                        error: (e) => this._showODataError(e)
                    });
                }
            });
        },

        _openDialog: function (title, initial, onSubmit) {
            const oFirst = new Input({ value: initial?.FirstName || "" });
            const oLast = new Input({ value: initial?.LastName || "" });
            const oSkills = new Input({ value: initial?.TopSkills || "" });
            const oPhone = new Input({ value: initial?.Phone || "" });
            const oEmail = new Input({ value: initial?.Email || "" });

            const form = new SimpleForm({
                editable: true,
                content: [
                    new Label({ text: "First Name" }), oFirst,
                    new Label({ text: "Last Name" }), oLast,
                    new Label({ text: "Top Skills" }), oSkills,
                    new Label({ text: "Phone" }), oPhone,
                    new Label({ text: "Email" }), oEmail
                ]
            });

            const dlg = new Dialog({
                title,
                content: [form],
                beginButton: new Button({
                    text: "Save",
                    press: () => {
                        const payload = {
                            FirstName: oFirst.getValue().trim(),
                            LastName: oLast.getValue().trim(),
                            TopSkills: oSkills.getValue(),
                            Phone: oPhone.getValue(),
                            Email: oEmail.getValue()
                        };
                        if (!payload.FirstName || !payload.LastName) {
                            MessageToast.show("First & Last Name are required");
                            return;
                        }
                        onSubmit(payload);
                        dlg.close();
                    }
                }),
                endButton: new Button({ text: "Cancel", press: () => dlg.close() }),
                afterClose: () => dlg.destroy()
            });

            dlg.open();
        },

        _showODataError: function (e) {
            try {
                const oErr = JSON.parse(e.responseText);
                MessageBox.error(oErr.error?.message?.value || "Operation failed");
            } catch (_) {
                MessageBox.error("Operation failed");
            }
        }
    });
});
