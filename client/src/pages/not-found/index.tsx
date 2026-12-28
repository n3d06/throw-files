import { useHistory } from "react-router-dom";
import styled from "styled-components";
import { Button, Footer } from "../../components";
import { usePageMeta } from "../../utils/page-meta";

const NotFound = () => {
  const history = useHistory();
  usePageMeta("Page not found · ThrowFiles", null);

  return (
    <>
      <Container>
        <h1>Page not found</h1>
        <p>Check the address, or start from the transfer page.</p>
        <Button variant="primary" onClick={() => history.push("/")}>
          Go to transfer
        </Button>
      </Container>
      <Footer />
    </>
  );
};

const Container = styled.main`
  padding: 40px 20px 60px;

  h1 {
    font-family: var(--font-logo);
    font-size: 24px;
    line-height: 32px;
    color: var(--heading);
  }

  p {
    margin: 8px 0 16px;
  }
`;

export default NotFound;
