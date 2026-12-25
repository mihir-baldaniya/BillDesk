import { FiEye, FiChevronRight } from "react-icons/fi";

import "../styles/ClientTable.css";
function ClientTable({ clients, onView }) {
  return (
    <>
      {/* Desktop Table */}
      <div className="client-table-container">
        <div className="client-table-scroll">
          <table className="client-table">
            <thead>
              <tr>
                <th>Client Name</th>
                <th>Business Name</th>
                <th>Phone Number</th>
                <th>Email Address</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {clients.map((client) => (
                <tr key={client._id}>
                  <td>
                    <div className="client-table-profile">
                      <div className="client-avatar">
                        {client.name.charAt(0).toUpperCase()}
                      </div>

                      <span className="client-table-name">
                        {client.name}
                      </span>
                    </div>
                  </td>

                  <td>{client.businessName || "—"}</td>

                  <td className="client-table-phone">
                    {client.phone || "—"}
                  </td>

                  <td>{client.email || "—"}</td>

                  {/* View Client */}
                  <td>
                    <div className="client-table-actions">
                      <button
                        type="button"
                        className="client-view-btn"
                        onClick={() => onView(client)}
                        title="View Client"
                        aria-label={`View ${client.name}`}
                      >
                        <FiEye size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Client List */}
      <div className="client-mobile-list">
        {clients.map((client) => (
          <button
            type="button"
            key={client._id}
            className="client-mobile-row"
            onClick={() => onView(client)}
          >
            <div className="client-avatar">
              {client.name.charAt(0).toUpperCase()}
            </div>

            <div className="client-mobile-info">
              <span className="client-mobile-name">
                {client.name}
              </span>

              <span className="client-mobile-business">
                {client.businessName || "Individual Client"}
              </span>
            </div>

            <FiChevronRight className="client-mobile-arrow" />
          </button>
        ))}
      </div>
    </>
  );
}

export default ClientTable;