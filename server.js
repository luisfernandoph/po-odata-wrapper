const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const POSTMAN_MOCK_URL =
  "https://097b07ea-aa69-42d9-a147-493d29960016.mock.pstmn.io/purchaseorders";

function normalizeData(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.value)) return data.value;
  if (Array.isArray(data.PurchaseOrders)) return data.PurchaseOrders;
  return [];
}

async function getPurchaseOrdersFromMock() {
  const response = await axios.get(POSTMAN_MOCK_URL, {
    headers: {
      Accept: "application/json"
    }
  });

  return normalizeData(response.data);
}

app.get("/", (req, res) => {
  res.send("POService is running. Use /odata/v4/POService/PurchaseOrders");
});

app.get("/odata/v4/POService", (req, res) => {
  res.json({
    "@odata.context": "/odata/v4/POService/$metadata",
    value: [
      {
        name: "PurchaseOrders",
        kind: "EntitySet",
        url: "PurchaseOrders"
      }
    ]
  });
});

app.get("/odata/v4/POService/PurchaseOrders", async (req, res) => {
  try {
    const data = await getPurchaseOrdersFromMock();

    res.json({
      "@odata.context": "/odata/v4/POService/$metadata#PurchaseOrders",
      value: data
    });
  } catch (error) {
    console.error("Postman Mock Error:", {
      status: error.response?.status,
      data: error.response?.data,
      url: error.config?.url,
      method: error.config?.method
    });

    res.status(500).json({
      error: "Error getting data from Postman Mock",
      status: error.response?.status,
      details: error.response?.data || error.message,
      url: error.config?.url
    });
  }
});

app.get("/odata/v4/POService/PurchaseOrders/:poNumber", async (req, res) => {
  try {
    const data = await getPurchaseOrdersFromMock();

    const po = data.find(
      item => String(item.PurchaseOrder) === String(req.params.poNumber)
    );

    if (!po) {
      return res.status(404).json({
        error: "Purchase Order not found",
        poNumber: req.params.poNumber
      });
    }

    res.json({
      "@odata.context": "/odata/v4/POService/$metadata#PurchaseOrders/$entity",
      ...po
    });
  } catch (error) {
    console.error("Postman Mock Error:", {
      status: error.response?.status,
      data: error.response?.data,
      url: error.config?.url,
      method: error.config?.method
    });

    res.status(500).json({
      error: "Error getting data from Postman Mock",
      status: error.response?.status,
      details: error.response?.data || error.message,
      url: error.config?.url
    });
  }
});

app.get("/odata/v4/POService/$metadata", (req, res) => {
  res.type("application/xml");
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx">
  <edmx:DataServices>
    <Schema Namespace="POService" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      <EntityType Name="PurchaseOrder">
        <Key>
          <PropertyRef Name="PurchaseOrder"/>
        </Key>
        <Property Name="PurchaseOrder" Type="Edm.String" Nullable="false"/>
        <Property Name="Product" Type="Edm.String"/>
        <Property Name="CreatedBy" Type="Edm.String"/>
        <Property Name="RequestedBy" Type="Edm.String"/>
        <Property Name="CreatedAt" Type="Edm.Date"/>
        <Property Name="Amount" Type="Edm.Decimal"/>
      </EntityType>
      <EntityContainer Name="EntityContainer">
        <EntitySet Name="PurchaseOrders" EntityType="POService.PurchaseOrder"/>
      </EntityContainer>
    </Schema>
  </edmx:DataServices>
</edmx:Edmx>`);
});

const port = process.env.PORT || 4004;

app.listen(port, () => {
  console.log(`PO OData wrapper running on port ${port}`);
});